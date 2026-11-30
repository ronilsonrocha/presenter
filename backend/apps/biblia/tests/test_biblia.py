import json

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import Church, User
from apps.biblia.models import BibleBook, BibleVerse, BibleVersion, ChurchBibleVersion


@pytest.fixture
def church_and_users(db):
    church = Church.objects.create(name='Igreja Central', email='central@igreja.com')
    church.set_access_password('123456')
    church.save()

    admin = User.objects.create_user(
        email='admin@central.com',
        password='StrongPassword!2026',
        first_name='Admin',
        last_name='Central',
        role=User.Role.ADMIN,
        church=church,
    )
    preacher = User.objects.create_user(
        email='pregador@central.com',
        password='StrongPassword!2026',
        first_name='Pregador',
        last_name='Central',
        role=User.Role.PREACHER,
        church=church,
    )
    other_church = Church.objects.create(name='Igreja Sul', email='sul@igreja.com')
    other_church.set_access_password('123456')
    other_church.save()
    other_admin = User.objects.create_user(
        email='admin@sul.com',
        password='StrongPassword!2026',
        first_name='Admin',
        last_name='Sul',
        role=User.Role.ADMIN,
        church=other_church,
    )
    return {
        'church': church,
        'admin': admin,
        'preacher': preacher,
        'other_church': other_church,
        'other_admin': other_admin,
    }


@pytest.mark.django_db
def test_admin_can_import_toggle_export_and_delete_custom_bible_version(
    church_and_users, settings, tmp_path
) -> None:
    settings.MEDIA_ROOT = tmp_path
    admin_client = APIClient()
    admin_client.force_authenticate(user=church_and_users['admin'])

    payload = {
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
                        },
                        {
                            'number': 3,
                            'text': 'E disse Deus: Haja luz; e houve luz.',
                            'metric_badge': 16,
                        },
                    ]
                },
            }
        ]
    }
    json_file = SimpleUploadedFile(
        'acf.json',
        json.dumps(payload).encode('utf-8'),
        content_type='application/json',
    )

    import_resp = admin_client.post(
        reverse('bible-version-list'),
        data={'code': 'acf', 'name': 'Almeida Corrigida Fiel', 'file': json_file},
        format='multipart',
    )
    assert import_resp.status_code == status.HTTP_201_CREATED
    version_id = import_resp.json()['id']
    assert import_resp.json()['code'] == 'ACF'
    assert BibleVerse.objects.filter(version_id=version_id).count() == 2

    # Preacher cannot import a Bible version
    preacher_client = APIClient()
    preacher_client.force_authenticate(user=church_and_users['preacher'])
    forbidden_resp = preacher_client.post(
        reverse('bible-version-list'),
        data={'code': 'NVI', 'name': 'Nova Versão Internacional'},
        format='json',
    )
    assert forbidden_resp.status_code == status.HTTP_403_FORBIDDEN

    # Export Bible JSON
    export_resp = preacher_client.get(reverse('bible-version-export', args=[version_id]))
    assert export_resp.status_code == status.HTTP_200_OK
    exported = json.loads(export_resp.content.decode('utf-8'))
    assert exported['code'] == 'ACF'
    assert exported['books'][0]['chapters']['1'][1]['text'].startswith('E disse Deus')

    # Admin disables version -> preacher no longer sees it
    toggle_resp = admin_client.patch(
        reverse('bible-version-detail', args=[version_id]),
        data={'is_enabled': False},
        format='json',
    )
    assert toggle_resp.status_code == status.HTTP_200_OK
    assert toggle_resp.json()['is_enabled'] is False

    preacher_list = preacher_client.get(reverse('bible-version-list'))
    assert preacher_list.json() == []

    # Deleting custom version removes DB record and physical uploaded file
    version_obj = BibleVersion.objects.get(pk=version_id)
    file_path = tmp_path / version_obj.file.name
    assert file_path.exists()

    delete_resp = admin_client.delete(reverse('bible-version-detail', args=[version_id]))
    assert delete_resp.status_code == status.HTTP_204_NO_CONTENT
    assert not BibleVersion.objects.filter(pk=version_id).exists()
    assert not file_path.exists()


@pytest.mark.django_db
def test_catalog_install_verse_search_and_bible_history_isolation(church_and_users) -> None:
    catalog_ver = BibleVersion.objects.create(
        code='ARC',
        name='ARC — Almeida Revista e Corrigida',
        source=BibleVersion.Source.DOWNLOADED,
    )
    genesis = BibleBook.objects.create(
        order=1,
        name='Gênesis',
        abbrev='Gn',
        testament=BibleBook.Testament.OLD,
        chapters_count=50,
    )
    BibleVerse.objects.create(
        version=catalog_ver,
        book=genesis,
        chapter=1,
        number=1,
        text='No princípio criou Deus os céus e a terra.',
        metric_badge=16,
    )

    admin_client = APIClient()
    admin_client.force_authenticate(user=church_and_users['admin'])

    catalog_resp = admin_client.get(reverse('bible-version-catalog'))
    assert catalog_resp.status_code == status.HTTP_200_OK
    assert [item['code'] for item in catalog_resp.json()] == ['ARC']

    install_resp = admin_client.post(reverse('bible-version-install', args=[catalog_ver.pk]))
    assert install_resp.status_code == status.HTTP_201_CREATED
    assert ChurchBibleVersion.objects.filter(
        church=church_and_users['church'],
        version=catalog_ver,
    ).exists()

    preacher_client = APIClient()
    preacher_client.force_authenticate(user=church_and_users['preacher'])

    verses_resp = preacher_client.get(
        reverse('bible-verse-list'),
        data={'version': 'ARC', 'book': genesis.pk, 'chapter': 1, 'search': 'céus'},
    )
    assert verses_resp.status_code == status.HTTP_200_OK
    assert len(verses_resp.json()) == 1

    history_resp = preacher_client.post(
        reverse('bible-history-list'),
        data={
            'version_code': 'ARC',
            'book': genesis.pk,
            'chapter': 1,
            'verse_number': 1,
            'reference': 'Gênesis 1:1',
            'text': 'No princípio criou Deus os céus e a terra.',
        },
        format='json',
    )
    assert history_resp.status_code == status.HTTP_201_CREATED
    history_id = history_resp.json()['id']

    # Other church admin cannot see or delete history from first church
    other_client = APIClient()
    other_client.force_authenticate(user=church_and_users['other_admin'])
    assert other_client.get(reverse('bible-history-list')).json() == []
    assert (
        other_client.delete(reverse('bible-history-detail', args=[history_id])).status_code
        == status.HTTP_404_NOT_FOUND
    )
