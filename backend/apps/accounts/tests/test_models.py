import pytest
from model_bakery import baker

from apps.accounts.models import Church, User


@pytest.mark.django_db
def test_church_hashes_and_verifies_access_password():
    """Garante que a senha da igreja é armazenada com hash seguro e validada corretamente."""
    church = baker.make(Church, name='Igreja Batista Central', email='contato@igreja.com')
    church.set_access_password('Igreja@2026')
    church.save()

    assert church.access_password != 'Igreja@2026'
    assert church.check_access_password('Igreja@2026') is True
    assert church.check_access_password('senha-errada') is False


@pytest.mark.django_db
def test_create_preacher_without_password_marks_first_access():
    """Pregador criado sem senha nasce com senha inutilizável para acionar o fluxo de 1º acesso."""
    church = baker.make(Church)
    preacher = User.objects.create_user(
        email='Lucas.Souza@Igreja.COM',
        first_name='Lucas',
        last_name='Souza',
        church=church,
    )

    assert preacher.email == 'lucas.souza@igreja.com'
    assert preacher.has_usable_password() is False
    assert preacher.get_full_name() == 'Lucas Souza'
    assert preacher.role == User.Role.PREACHER


@pytest.mark.django_db
def test_create_superuser_sets_staff_and_admin_role():
    """Garante compatibilidade do UserManager customizado com createsuperuser."""
    superuser = User.objects.create_superuser(
        email='root@igreja.com',
        password='SuperStrongPassword!2026',
        first_name='Root',
        last_name='Admin',
    )

    assert superuser.is_staff is True
    assert superuser.is_superuser is True
    assert superuser.role == User.Role.ADMIN
    assert superuser.check_password('SuperStrongPassword!2026') is True
