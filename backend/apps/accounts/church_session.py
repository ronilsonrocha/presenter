from django.core import signing
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.request import Request

from .models import Church

CHURCH_TOKEN_SALT = 'church-presenter-session'
CHURCH_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30  # 30 dias quando "Permanecer conectado"


def create_church_token(church: Church) -> str:
    """Assina o identificador da igreja com `django.core.signing` para a Etapa 2 do login."""
    return signing.dumps({'church_id': church.pk}, salt=CHURCH_TOKEN_SALT)


def resolve_church_from_header(request: Request) -> Church:
    """
    Valida o token assinado (`django.core.signing`) enviado no cabeçalho `X-Church-Token`.
    Evita spoofing de `email` ou `church_id` via localStorage na Etapa 2 do login.
    """
    token = request.headers.get('X-Church-Token', '').strip()
    if not token:
        raise AuthenticationFailed('Sessão da igreja ausente. Faça login com a conta da igreja.')

    try:
        payload = signing.loads(
            token,
            salt=CHURCH_TOKEN_SALT,
            max_age=CHURCH_SESSION_MAX_AGE_SECONDS,
        )
        church_id = payload.get('church_id')
        return Church.objects.get(pk=church_id, is_active=True)
    except (signing.BadSignature, signing.SignatureExpired, Church.DoesNotExist) as exc:
        raise AuthenticationFailed('Sessão da igreja inválida ou expirada.') from exc
