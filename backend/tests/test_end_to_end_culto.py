import asyncio
import io
import json
import re

import pytest
from channels.testing import WebsocketCommunicator
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import Church, User
from apps.biblia.models import BibleBook
from config.asgi import application


def _fake_png(name: str = 'culto.png') -> SimpleUploadedFile:
    buf = io.BytesIO()
    Image.new('RGB', (16, 16), color=(15, 23, 42)).save(buf, format='PNG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/png')


@pytest.mark.django_db(transaction=True)
def test_full_church_workflow_across_accounts_biblia_midias_and_projecao(
    settings, tmp_path
) -> None:
    """
    Teste de integração ponta a ponta validando a comunicação entre todos os apps:
    `accounts` -> `biblia` -> `midias` -> `projecao` (REST + WebSocket).
    """
    settings.MEDIA_ROOT = tmp_path

    # 1. Setup inicial de igreja + admin
    church = Church.objects.create(name='Igreja Batista Central', email='contato@batista.com')
    church.set_access_password('Igreja@2026')
    church.save()
    User.objects.create_user(
        email='admin@batista.com',
        password='AdminStrong!2026',
        first_name='João',
        last_name='Silva',
        role=User.Role.ADMIN,
        role_label='Administrador',
        church=church,
    )

    anon = APIClient()

    # 2. Login inicial da igreja (accounts)
    church_login = anon.post(
        reverse('church-login'),
        data={'email': 'contato@batista.com', 'password': 'Igreja@2026'},
        format='json',
    )
    assert church_login.status_code == status.HTTP_200_OK
    church_token = church_login.json()['church_token']

    # 3. Admin autentica via JWT e cadastra um pregador sem senha (1º acesso)
    admin_jwt = anon.post(
        reverse('token-obtain-pair'),
        data={'email': 'admin@batista.com', 'password': 'AdminStrong!2026'},
        format='json',
    ).json()['access']

    admin_client = APIClient()
    admin_client.credentials(HTTP_AUTHORIZATION=f'Bearer {admin_jwt}')

    created_preacher = admin_client.post(
        reverse('preacher-list'),
        data={
            'first_name': 'Lucas',
            'last_name': 'Souza',
            'email': 'lucas@batista.com',
            'phone': '(11) 99999-0003',
            'role_label': 'Pregador',
            'gender': User.Gender.MALE,
            'age': 29,
            'address': {
                'street': 'Rua Esperança',
                'number': '85',
                'neighborhood': 'Bela Vista',
                'postal_code': '01310100',
                'city': 'São Paulo',
                'state': 'SP',
                'country': 'Brasil',
            },
        },
        format='json',
    )
    assert created_preacher.status_code == status.HTTP_201_CREATED
    preacher_id = created_preacher.json()['id']

    # 4. Pregador recebe link de 1º acesso, define senha e faz login JWT
    anon.post(
        reverse('password-first-access'),
        data={'preacher_id': preacher_id},
        format='json',
        headers={'X-Church-Token': church_token},
    )
    match = re.search(r'uid=([^&\s]+)&token=([^\s]+)', mail.outbox[-1].body)
    assert match is not None

    confirm_resp = anon.post(
        reverse('password-confirm'),
        data={
            'uid': match.group(1),
            'token': match.group(2),
            'new_password': 'LucasStrong!2026',
            'confirm_password': 'LucasStrong!2026',
        },
        format='json',
    )
    assert confirm_resp.status_code == status.HTTP_200_OK

    preacher_jwt = anon.post(
        reverse('token-obtain-pair'),
        data={'email': 'lucas@batista.com', 'password': 'LucasStrong!2026'},
        format='json',
    ).json()['access']

    preacher_client = APIClient()
    preacher_client.credentials(HTTP_AUTHORIZATION=f'Bearer {preacher_jwt}')

    # 5. Admin importa versão bíblica -> Pregador consulta versículo e grava no histórico (biblia)
    bible_payload = {
        'books': [
            {
                'order': 1,
                'name': 'Gênesis',
                'abbrev': 'Gn',
                'testament': 'AT',
                'chapters': {
                    '1': [
                        {
                            'number': 1,
                            'text': 'NO princípio criou Deus os céus e a terra.',
                            'metric_badge': 16,
                        }
                    ]
                },
            }
        ]
    }
    admin_client.post(
        reverse('bible-version-list'),
        data={
            'code': 'ACF',
            'name': 'Almeida Corrigida Fiel',
            'file': SimpleUploadedFile(
                'acf.json',
                json.dumps(bible_payload).encode('utf-8'),
                content_type='application/json',
            ),
        },
        format='multipart',
    )

    verses = preacher_client.get(reverse('bible-verse-list'), data={'version': 'ACF'}).json()
    assert len(verses) == 1
    genesis = BibleBook.objects.get(name='Gênesis')

    preacher_client.post(
        reverse('bible-history-list'),
        data={
            'version_code': 'ACF',
            'book': genesis.pk,
            'chapter': 1,
            'verse_number': 1,
            'reference': 'Gênesis 1:1',
            'text': verses[0]['text'],
        },
        format='json',
    )

    # 6. Pregador sobe imagem e música no acervo (midias)
    img = preacher_client.post(
        reverse('image-asset-list'),
        data={
            'title': 'Fundo_Culto.png',
            'folder_name': 'Culto da Família',
            'file': _fake_png(),
        },
        format='multipart',
    ).json()
    music = preacher_client.post(
        reverse('music-track-list'),
        data={
            'title': 'Bondade de Deus',
            'artist': 'Isaías Saad',
            'duration_seconds': 292,
            'file': SimpleUploadedFile('bondade.mp3', b'ID3', content_type='audio/mpeg'),
        },
        format='multipart',
    ).json()

    # 7. Pregador monta roteiro com versículo + imagem + música (projecao)
    schedule = preacher_client.post(
        reverse('schedule-plan-list'),
        data={'name': 'Culto da Noite', 'date': '2026-12-06'},
        format='json',
    ).json()
    preacher_client.post(
        reverse('schedule-plan-add-item', args=[schedule['id']]),
        data={
            'kind': 'bible',
            'target_id': 'Gênesis-1-1',
            'title': 'Gênesis 1:1',
            'bible_version': 'ACF',
            'bible_verse_number': 1,
        },
        format='json',
    )
    preacher_client.post(
        reverse('schedule-plan-add-item', args=[schedule['id']]),
        data={'kind': 'image', 'target_id': str(img['id']), 'title': img['title']},
        format='json',
    )
    preacher_client.post(
        reverse('schedule-plan-add-item', args=[schedule['id']]),
        data={'kind': 'music', 'target_id': str(music['id']), 'title': music['title']},
        format='json',
    )

    # 8. Telão conectado via WebSocket recebe em tempo real atualização feita via REST
    async def verify_rest_to_ws_sync() -> None:
        projector = WebsocketCommunicator(application, f'/ws/projecao/?token={preacher_jwt}')
        connected, _ = await projector.connect()
        assert connected
        initial_snap = await projector.receive_json_from()
        assert initial_snap['type'] == 'projection.snapshot'

        # Dispara projeção via endpoint REST em thread separada
        def trigger_rest_projection() -> int:
            resp = preacher_client.patch(
                reverse('projection-state'),
                data={
                    'is_cleared': False,
                    'content_kind': 'bible',
                    'active_payload': {'reference': 'Gênesis 1:1', 'text': verses[0]['text']},
                },
                format='json',
            )
            return resp.status_code

        rest_status = await asyncio.to_thread(trigger_rest_projection)
        assert rest_status == status.HTTP_200_OK

        live_msg = await projector.receive_json_from()
        assert live_msg['type'] == 'projection.snapshot'
        assert live_msg['data']['state']['active_payload']['reference'] == 'Gênesis 1:1'
        await projector.disconnect()

    asyncio.run(verify_rest_to_ws_sync())
