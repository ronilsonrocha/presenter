import asyncio

import pytest
from channels.testing import WebsocketCommunicator
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from apps.accounts.models import Church, User
from apps.projecao.models import ProjectionState
from config.asgi import application


@pytest.fixture
def projecao_context(db):
    church_a = Church.objects.create(name='Igreja A', email='a@proj.com')
    church_a.set_access_password('123456')
    church_a.save()
    preacher_a = User.objects.create_user(
        email='operador@a.com',
        password='StrongPassword!2026',
        first_name='Operador',
        last_name='A',
        role=User.Role.PREACHER,
        church=church_a,
    )

    church_b = Church.objects.create(name='Igreja B', email='b@proj.com')
    church_b.set_access_password('123456')
    church_b.save()
    preacher_b = User.objects.create_user(
        email='operador@b.com',
        password='StrongPassword!2026',
        first_name='Operador',
        last_name='B',
        role=User.Role.PREACHER,
        church=church_b,
    )
    return {
        'church_a': church_a,
        'preacher_a': preacher_a,
        'church_b': church_b,
        'preacher_b': preacher_b,
    }


@pytest.mark.django_db
def test_projection_settings_state_clear_and_schedule_crud(projecao_context) -> None:
    client = APIClient()
    client.force_authenticate(user=projecao_context['preacher_a'])

    # Projection settings auto-create + patch
    get_settings = client.get(reverse('projection-settings'))
    assert get_settings.status_code == status.HTTP_200_OK
    assert get_settings.json()['font_size_scale'] == 4.8

    patch_settings = client.patch(
        reverse('projection-settings'),
        data={'font_size_scale': 6.0, 'is_uppercase': True},
        format='json',
    )
    assert patch_settings.status_code == status.HTTP_200_OK
    assert patch_settings.json()['font_size_scale'] == 6.0
    assert patch_settings.json()['is_uppercase'] is True

    # Live state + clear
    patch_state = client.patch(
        reverse('projection-state'),
        data={
            'is_cleared': False,
            'content_kind': ProjectionState.ContentKind.BIBLE,
            'active_payload': {'reference': 'Gênesis 1:1', 'text': 'No princípio...'},
        },
        format='json',
    )
    assert patch_state.status_code == status.HTTP_200_OK
    assert patch_state.json()['content_kind'] == 'bible'

    clear_resp = client.post(reverse('projection-state-clear'))
    assert clear_resp.status_code == status.HTTP_200_OK
    assert clear_resp.json()['is_cleared'] is True
    assert clear_resp.json()['content_kind'] == 'none'

    # Schedule plan CRUD + add items + reorder + multi-tenant block
    sched_resp = client.post(
        reverse('schedule-plan-list'),
        data={'name': 'Culto de Domingo', 'date': '2026-12-06'},
        format='json',
    )
    assert sched_resp.status_code == status.HTTP_201_CREATED
    sched_id = sched_resp.json()['id']

    item1 = client.post(
        reverse('schedule-plan-add-item', args=[sched_id]),
        data={
            'kind': 'bible',
            'target_id': 'Gênesis-1-1',
            'title': 'Gênesis 1:1',
            'bible_version': 'ACF',
            'bible_verse_number': 1,
        },
        format='json',
    ).json()
    item2 = client.post(
        reverse('schedule-plan-add-item', args=[sched_id]),
        data={'kind': 'music', 'target_id': '1', 'title': 'Grandioso És Tu'},
        format='json',
    ).json()

    reorder_resp = client.post(
        reverse('schedule-plan-reorder-items', args=[sched_id]),
        data={'item_ids': [item2['id'], item1['id']]},
        format='json',
    )
    assert reorder_resp.status_code == status.HTTP_200_OK
    assert [it['id'] for it in reorder_resp.json()['items']] == [item2['id'], item1['id']]

    other_client = APIClient()
    other_client.force_authenticate(user=projecao_context['preacher_b'])
    assert other_client.get(reverse('schedule-plan-list')).json() == []
    assert (
        other_client.delete(reverse('schedule-item-detail', args=[item1['id']])).status_code
        == status.HTTP_404_NOT_FOUND
    )


@pytest.mark.django_db(transaction=True)
def test_projection_websocket_auth_isolation_and_live_broadcast(projecao_context) -> None:
    token_a = str(AccessToken.for_user(projecao_context['preacher_a']))
    token_b = str(AccessToken.for_user(projecao_context['preacher_b']))

    async def scenario() -> None:
        # Unauthenticated / invalid token rejected
        unauth = WebsocketCommunicator(application, '/ws/projecao/?token=invalido')
        connected, close_code = await unauth.connect()
        assert not connected or close_code == 4401

        # Two screens on Church A + one screen on Church B
        screen_a1 = WebsocketCommunicator(application, f'/ws/projecao/?token={token_a}')
        screen_a2 = WebsocketCommunicator(application, f'/ws/projecao/?token={token_a}')
        screen_b = WebsocketCommunicator(application, f'/ws/projecao/?token={token_b}')

        ok_a1, _ = await screen_a1.connect()
        ok_a2, _ = await screen_a2.connect()
        ok_b, _ = await screen_b.connect()
        assert ok_a1 and ok_a2 and ok_b

        # Initial snapshots
        snap_a1 = await screen_a1.receive_json_from()
        snap_a2 = await screen_a2.receive_json_from()
        snap_b = await screen_b.receive_json_from()
        assert snap_a1['type'] == 'projection.snapshot'
        assert snap_a2['type'] == 'projection.snapshot'
        assert snap_b['type'] == 'projection.snapshot'

        # Screen A1 projects a verse -> Screen A2 receives it, Screen B stays isolated
        await screen_a1.send_json_to(
            {
                'action': 'project',
                'content_kind': 'bible',
                'active_payload': {'reference': 'Salmos 23:1', 'text': 'O Senhor é o meu pastor.'},
            }
        )
        update_a1 = await screen_a1.receive_json_from()
        update_a2 = await screen_a2.receive_json_from()
        assert update_a1['data']['state']['content_kind'] == 'bible'
        assert update_a2['data']['state']['active_payload']['reference'] == 'Salmos 23:1'
        assert await screen_b.receive_nothing(timeout=0.1)

        # Clear projection via WebSocket
        await screen_a1.send_json_to({'action': 'clear'})
        cleared_a2 = await screen_a2.receive_json_from()
        assert cleared_a2['data']['state']['is_cleared'] is True
        assert cleared_a2['data']['state']['content_kind'] == 'none'

        await screen_a1.disconnect()
        await screen_a2.disconnect()
        await screen_b.disconnect()

    asyncio.run(scenario())
