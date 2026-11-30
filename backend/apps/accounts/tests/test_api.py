import io
import re
from pathlib import Path

import pytest
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from model_bakery import baker
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import Church, User


def make_test_png(name: str = 'avatar.png') -> SimpleUploadedFile:
    buffer = io.BytesIO()
    Image.new('RGB', (16, 16), color=(37, 99, 235)).save(buffer, format='PNG')
    return SimpleUploadedFile(name, buffer.getvalue(), content_type='image/png')


def build_preacher_payload(email: str = 'daniel.costa@igreja.com') -> dict[str, object]:
    return {
        'first_name': 'Daniel',
        'last_name': 'Costa',
        'email': email,
        'phone': '(71) 99999-8888',
        'role_label': 'Evangelista',
        'gender': 'Masculino',
        'age': 34,
        'address': {
            'street': 'Rua das Flores',
            'number': '120',
            'neighborhood': 'Pituba',
            'postal_code': '41830-450',
            'city': 'Salvador',
            'state': 'BA',
            'country': 'Brasil',
            'reference_point': 'Próximo à praça',
        },
    }


@pytest.fixture
def church_with_admin(db) -> tuple[Church, User]:
    church = baker.make(Church, name='Igreja Batista Central', email='central@igreja.com')
    church.set_access_password('Igreja@2026')
    church.save()

    admin_user = User.objects.create_user(
        email='admin.central@igreja.com',
        password='AdminStrongPassword!2026',
        first_name='Admin',
        last_name='Central',
        church=church,
        role=User.Role.ADMIN,
        role_label='Administrador',
    )
    return church, admin_user


@pytest.mark.django_db
def test_church_login_and_session_profiles_isolation(church_with_admin):
    """Etapa 1 retorna token assinado + perfis somente daquela igreja."""
    church, _admin = church_with_admin
    other_church = baker.make(Church, name='Outra Igreja', email='outra@igreja.com')
    other_church.set_access_password('Outra@2026')
    other_church.save()

    p1 = User.objects.create_user(
        email='joao@igreja.com',
        password='PreacherPassword!2026',
        first_name='João',
        last_name='Silva',
        church=church,
        role=User.Role.PREACHER,
    )
    User.objects.create_user(
        email='pedro@outra.com',
        password='PreacherPassword!2026',
        first_name='Pedro',
        last_name='Alves',
        church=other_church,
        role=User.Role.PREACHER,
    )

    client = APIClient()

    wrong = client.post(
        reverse('church-login'),
        {'email': 'central@igreja.com', 'password': 'errada'},
        format='json',
    )
    assert wrong.status_code == 401

    res = client.post(
        reverse('church-login'),
        {'email': 'central@igreja.com', 'password': 'Igreja@2026'},
        format='json',
    )
    assert res.status_code == 200
    body = res.json()
    assert body['church']['name'] == 'Igreja Batista Central'
    assert [p['id'] for p in body['profiles']] == [p1.pk]

    # Consulta subsequente via X-Church-Token (usada por "Permanecer conectado")
    tampered = client.get(reverse('church-profiles'), headers={'X-Church-Token': 'invalido'})
    assert tampered.status_code == 401

    valid = client.get(
        reverse('church-profiles'),
        headers={'X-Church-Token': body['church_token']},
    )
    assert valid.status_code == 200
    assert len(valid.json()['profiles']) == 1


@pytest.mark.django_db
def test_admin_crud_preachers_and_multi_tenant_permissions(church_with_admin):
    """Admin da Igreja A gerencia seus pregadores; outro Admin e pregadores comuns não acessam."""
    church_a, admin_a = church_with_admin
    church_b = baker.make(Church, name='Igreja B', email='b@igreja.com')
    admin_b = User.objects.create_user(
        email='admin.b@igreja.com',
        password='AdminBPassword!2026',
        first_name='Admin',
        last_name='B',
        church=church_b,
        role=User.Role.ADMIN,
    )
    preacher_a = User.objects.create_user(
        email='joao@igreja.com',
        password='PreacherPassword!2026',
        first_name='João',
        last_name='Silva',
        church=church_a,
        role=User.Role.PREACHER,
    )

    client = APIClient()
    # Sem autenticação -> 401
    assert client.get(reverse('preacher-list')).status_code == 401

    # Pregador comum não acessa painel Admin -> 403
    client.force_authenticate(user=preacher_a)
    assert client.get(reverse('preacher-list')).status_code == 403

    # Admin A cria novo pregador sem senha (1º acesso)
    client.force_authenticate(user=admin_a)
    created = client.post(
        reverse('preacher-list'),
        build_preacher_payload(),
        format='json',
    )
    assert created.status_code == 201, created.json()
    created_id = created.json()['id']
    assert created.json()['has_password'] is False

    # Admin A edita o pregador
    patched = client.patch(
        reverse('preacher-detail', args=[created_id]),
        {'role_label': 'Pastor Auxiliar'},
        format='json',
    )
    assert patched.status_code == 200
    assert patched.json()['role_label'] == 'Pastor Auxiliar'

    # Admin B não vê nem pode excluir pregador da Igreja A
    client.force_authenticate(user=admin_b)
    assert client.get(reverse('preacher-list')).json() == []
    assert client.delete(reverse('preacher-detail', args=[created_id])).status_code == 404


@pytest.mark.django_db
def test_church_detail_update_and_admin_cannot_have_self_photo(church_with_admin):
    """Admin edita dados da própria igreja; Admin não pode enviar foto própria."""
    church, admin_user = church_with_admin
    client = APIClient()
    client.force_authenticate(user=admin_user)

    res = client.patch(
        reverse('church-detail'),
        {'city': 'Salvador - BA', 'reference_point': 'Em frente ao parque'},
        format='json',
    )
    assert res.status_code == 200
    church.refresh_from_db()
    assert church.city == 'Salvador - BA'
    assert church.reference_point == 'Em frente ao parque'

    # Admin representa a igreja -> endpoint de foto pessoal retorna 403
    photo_attempt = client.patch(
        reverse('preacher-self-photo'),
        {'photo': make_test_png()},
        format='multipart',
    )
    assert photo_attempt.status_code == 403


@pytest.mark.django_db
def test_preacher_photo_upload_and_physical_cleanup_on_delete(
    church_with_admin,
    settings,
    tmp_path: Path,
):
    """Pregador altera própria foto e `post_delete` remove o arquivo físico ao excluí-lo."""
    settings.MEDIA_ROOT = tmp_path
    church, admin_user = church_with_admin
    preacher = User.objects.create_user(
        email='lucas@igreja.com',
        password='PreacherPassword!2026',
        first_name='Lucas',
        last_name='Souza',
        church=church,
        role=User.Role.PREACHER,
    )

    client = APIClient()
    client.force_authenticate(user=preacher)
    upload = client.patch(
        reverse('preacher-self-photo'),
        {'photo': make_test_png('lucas.png')},
        format='multipart',
    )
    assert upload.status_code == 200, upload.json()
    preacher.refresh_from_db()
    photo_path = Path(preacher.photo.path)
    assert photo_path.exists() is True

    # Admin remove o pregador -> signal post_delete apaga arquivo do disco
    client.force_authenticate(user=admin_user)
    deleted = client.delete(reverse('preacher-detail', args=[preacher.pk]))
    assert deleted.status_code == 204
    assert photo_path.exists() is False


@pytest.mark.django_db
def test_first_access_email_flow_and_jwt_login(church_with_admin):
    """
    Fluxo completo de 1º acesso:
    Admin cria pregador -> 1º acesso envia link no e-mail -> define senha ->
    token fica inválido para reuso -> pregador entra normalmente com JWT + troca senha.
    """
    church, admin_user = church_with_admin
    client = APIClient()

    church_login = client.post(
        reverse('church-login'),
        {'email': church.email, 'password': 'Igreja@2026'},
        format='json',
    )
    church_token = church_login.json()['church_token']

    client.force_authenticate(user=admin_user)
    created = client.post(reverse('preacher-list'), build_preacher_payload(), format='json')
    preacher_id = created.json()['id']

    # Solicita 1º acesso
    client.force_authenticate(user=None)
    mail.outbox.clear()
    first_access = client.post(
        reverse('password-first-access'),
        {'preacher_id': preacher_id},
        headers={'X-Church-Token': church_token},
        format='json',
    )
    assert first_access.status_code == 200
    assert len(mail.outbox) == 1
    assert mail.outbox[0].to == ['daniel.costa@igreja.com']

    match = re.search(r'uid=([^&\s]+)&token=([^\s]+)', mail.outbox[0].body)
    assert match is not None
    uid, token = match.group(1), match.group(2)

    # Confirma criação de senha pelo link
    confirm = client.post(
        reverse('password-confirm'),
        {
            'uid': uid,
            'token': token,
            'new_password': 'MinhaNovaSenha!2026',
            'confirm_password': 'MinhaNovaSenha!2026',
        },
        format='json',
    )
    assert confirm.status_code == 200

    # Reuso do mesmo token deve falhar (uso único nativo do default_token_generator)
    reuse = client.post(
        reverse('password-confirm'),
        {
            'uid': uid,
            'token': token,
            'new_password': 'OutraSenha!2026',
            'confirm_password': 'OutraSenha!2026',
        },
        format='json',
    )
    assert reuse.status_code == 400

    # Pregador entra normalmente obtendo JWT
    jwt_res = client.post(
        reverse('token-obtain-pair'),
        {'email': 'daniel.costa@igreja.com', 'password': 'MinhaNovaSenha!2026'},
        format='json',
    )
    assert jwt_res.status_code == 200
    access_token = jwt_res.json()['access']
    assert jwt_res.json()['user']['role'] == 'preacher'

    # Troca autenticada com os 3 campos
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
    change = client.post(
        reverse('password-change'),
        {
            'current_password': 'MinhaNovaSenha!2026',
            'new_password': 'SenhaTrocada!2026',
            'confirm_password': 'SenhaTrocada!2026',
        },
        format='json',
    )
    assert change.status_code == 200
