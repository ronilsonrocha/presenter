import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import Church, User
from apps.midias.models import ImageAsset, MusicTrack, PresentationAsset


def _fake_png(name: str = 'arte.png') -> SimpleUploadedFile:
    buf = io.BytesIO()
    Image.new('RGB', (16, 16), color=(37, 99, 235)).save(buf, format='PNG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/png')


@pytest.fixture
def midias_context(db):
    church_a = Church.objects.create(name='Igreja A', email='a@igreja.com')
    church_a.set_access_password('123456')
    church_a.save()
    preacher_a = User.objects.create_user(
        email='pregador@a.com',
        password='StrongPassword!2026',
        first_name='Paulo',
        last_name='Silva',
        role=User.Role.PREACHER,
        church=church_a,
    )

    church_b = Church.objects.create(name='Igreja B', email='b@igreja.com')
    church_b.set_access_password('123456')
    church_b.save()
    preacher_b = User.objects.create_user(
        email='pregador@b.com',
        password='StrongPassword!2026',
        first_name='Lucas',
        last_name='Souza',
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
def test_image_upload_folder_auto_creation_signal_cleanup_and_tenant_isolation(
    midias_context, settings, tmp_path
) -> None:
    settings.MEDIA_ROOT = tmp_path
    client_a = APIClient()
    client_a.force_authenticate(user=midias_context['preacher_a'])

    create_resp = client_a.post(
        reverse('image-asset-list'),
        data={
            'title': 'Santa_Ceia.png',
            'folder_name': 'Santa Ceia',
            'file': _fake_png('santa_ceia.png'),
        },
        format='multipart',
    )
    assert create_resp.status_code == status.HTTP_201_CREATED
    image_id = create_resp.json()['id']
    assert create_resp.json()['folder_name'] == 'Santa Ceia'

    image_obj = ImageAsset.objects.get(pk=image_id)
    saved_path = tmp_path / image_obj.file.name
    assert saved_path.exists()

    # Church B cannot view or delete Church A images
    client_b = APIClient()
    client_b.force_authenticate(user=midias_context['preacher_b'])
    assert client_b.get(reverse('image-asset-list')).json() == []
    assert (
        client_b.delete(reverse('image-asset-detail', args=[image_id])).status_code
        == status.HTTP_404_NOT_FOUND
    )

    # Deleting from Church A deletes physical file via post_delete signal
    del_resp = client_a.delete(reverse('image-asset-detail', args=[image_id]))
    assert del_resp.status_code == status.HTTP_204_NO_CONTENT
    assert not saved_path.exists()


@pytest.mark.django_db
def test_pdf_video_and_music_validation_and_search(midias_context, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    client = APIClient()
    client.force_authenticate(user=midias_context['preacher_a'])

    # Invalid extension blocked natively by FileExtensionValidator
    invalid_pdf = SimpleUploadedFile('malware.exe', b'binary', content_type='application/octet-stream')
    bad_resp = client.post(
        reverse('presentation-asset-list'),
        data={'title': 'Invalido', 'file': invalid_pdf},
        format='multipart',
    )
    assert bad_resp.status_code == status.HTTP_400_BAD_REQUEST

    valid_pdf = SimpleUploadedFile('licao.pdf', b'%PDF-1.4\n', content_type='application/pdf')
    ok_pdf = client.post(
        reverse('presentation-asset-list'),
        data={'title': 'Escola_Dominical_01.pdf', 'file': valid_pdf},
        format='multipart',
    )
    assert ok_pdf.status_code == status.HTTP_201_CREATED
    assert PresentationAsset.objects.filter(church=midias_context['church_a']).count() == 1

    # Music upload + search filter
    mp3 = SimpleUploadedFile('louvor.mp3', b'ID3fake', content_type='audio/mpeg')
    ok_music = client.post(
        reverse('music-track-list'),
        data={'title': 'Grandioso És Tu', 'artist': 'Harpa Cristã', 'duration_seconds': 254, 'file': mp3},
        format='multipart',
    )
    assert ok_music.status_code == status.HTTP_201_CREATED

    search_resp = client.get(reverse('music-track-list'), data={'search': 'Harpa'})
    assert search_resp.status_code == status.HTTP_200_OK
    assert len(search_resp.json()) == 1
    assert MusicTrack.objects.get(pk=ok_music.json()['id']).title == 'Grandioso És Tu'
