import pytest
from django.conf import settings
from django.urls import reverse
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_health_check_returns_ok():
    """Garante que a rota /api/health/ dentro do app `core` responde HTTP 200."""
    client = APIClient()
    response = client.get(reverse('api-health'))

    assert response.status_code == 200
    assert response.json() == {'status': 'ok', 'database': 'sqlite'}


def test_drf_defaults_to_authenticated_jwt():
    """Garante política 'seguro por padrão': toda rota exige JWT salvo exceção explícita."""
    assert (
        'rest_framework_simplejwt.authentication.JWTAuthentication'
        in settings.REST_FRAMEWORK['DEFAULT_AUTHENTICATION_CLASSES']
    )
    assert (
        'rest_framework.permissions.IsAuthenticated'
        in settings.REST_FRAMEWORK['DEFAULT_PERMISSION_CLASSES']
    )
