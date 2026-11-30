import pytest
from model_bakery import baker

from apps.accounts.models import Church, User
from apps.accounts.serializers import (
    ChangePasswordSerializer,
    ChurchSerializer,
    PreacherAdminSerializer,
    PreacherPublicSerializer,
)


def build_valid_preacher_payload() -> dict[str, object]:
    return {
        'first_name': 'Daniel',
        'last_name': 'Costa',
        'email': 'Daniel.Costa@Igreja.com',
        'phone': '(71) 99999-8888',
        'role_label': 'Evangelista',
        'gender': 'Masculino',
        'age': 34,
        'address': {
            'street': 'Rua das Flores',
            'number': '120',
            'neighborhood': 'Pituba',
            'postal_code': '41830450',
            'city': 'Salvador',
            'state': 'BA',
            'country': 'Brasil',
            'reference_point': '',
        },
    }


@pytest.mark.django_db
def test_church_serializer_never_exposes_access_password():
    """Garante que o JSON da igreja não vaza o hash `access_password`."""
    church = baker.make(Church, name='Igreja Central', email='central@igreja.com')
    church.set_access_password('Segredo123!')
    church.save()

    data = ChurchSerializer(church).data

    assert data['name'] == 'Igreja Central'
    assert 'access_password' not in data


@pytest.mark.django_db
def test_preacher_admin_serializer_creates_with_first_access_and_nested_address():
    """
    Valida cadastro completo pelo Admin:
    - CEP é normalizado (`41830-450`);
    - `reference_point` é opcional;
    - pregador nasce sem senha utilizável (`has_password=False`).
    """
    church = baker.make(Church)
    serializer = PreacherAdminSerializer(data=build_valid_preacher_payload())

    assert serializer.is_valid(), serializer.errors
    preacher = serializer.save(church=church)

    assert preacher.email == 'daniel.costa@igreja.com'
    assert preacher.address_postal_code == '41830-450'
    assert preacher.has_usable_password() is False

    serialized = PreacherAdminSerializer(preacher).data
    assert serialized['has_password'] is False
    assert serialized['address']['city'] == 'Salvador'
    assert serialized['address']['state'] == 'BA'
    assert 'password' not in serialized


@pytest.mark.django_db
def test_preacher_admin_serializer_rejects_missing_required_fields_and_duplicate_email():
    """Telefone, função, idade e endereço (exceto ponto de referência) são obrigatórios."""
    church = baker.make(Church)
    baker.make(User, email='daniel.costa@igreja.com', church=church)

    payload = build_valid_preacher_payload()
    payload['phone'] = ''
    del payload['address']['postal_code']  # type: ignore[attr-defined]

    serializer = PreacherAdminSerializer(data=payload)
    assert serializer.is_valid() is False
    assert 'email' in serializer.errors
    assert 'phone' in serializer.errors
    assert 'address' in serializer.errors


@pytest.mark.django_db
def test_preacher_public_serializer_hides_private_contact_and_address():
    """Lista de seleção de perfis expõe apenas nome, cargo, cor/foto e status de 1º acesso."""
    preacher = User.objects.create_user(
        email='joao@igreja.com',
        password='SenhaForte!2026',
        first_name='João',
        last_name='Silva',
        phone='(11) 99999-0001',
        address_street='Rua Privada',
    )

    data = PreacherPublicSerializer(preacher).data
    assert data['has_password'] is True
    assert data['name'] == 'João Silva'
    assert 'phone' not in data
    assert 'address' not in data
    assert 'email' not in data


@pytest.mark.django_db
def test_change_password_serializer_requires_current_and_matching_confirmation():
    """Valida os 3 campos de troca de senha (`current`, `new`, `confirm`)."""
    user = User.objects.create_user(
        email='admin@igreja.com',
        password='SenhaAtual!2026',
        first_name='Admin',
        last_name='Igreja',
    )

    wrong_current = ChangePasswordSerializer(
        data={
            'current_password': 'errada',
            'new_password': 'NovaSenha!2026',
            'confirm_password': 'NovaSenha!2026',
        },
        context={'user': user},
    )
    assert wrong_current.is_valid() is False
    assert 'current_password' in wrong_current.errors

    mismatch = ChangePasswordSerializer(
        data={
            'current_password': 'SenhaAtual!2026',
            'new_password': 'NovaSenha!2026',
            'confirm_password': 'Diferente!2026',
        },
        context={'user': user},
    )
    assert mismatch.is_valid() is False
    assert 'confirm_password' in mismatch.errors

    valid = ChangePasswordSerializer(
        data={
            'current_password': 'SenhaAtual!2026',
            'new_password': 'NovaSenha!2026',
            'confirm_password': 'NovaSenha!2026',
        },
        context={'user': user},
    )
    assert valid.is_valid(), valid.errors
