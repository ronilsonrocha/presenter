from django.apps import AppConfig


class AccountsConfig(AppConfig):
    """Configuração do app `accounts` (Igrejas, Admin, Pregadores e Autenticação)."""

    name = 'apps.accounts'

    def ready(self) -> None:
        # Registra os signals nativos (`post_delete` / `pre_save`) quando o app inicializa.
        from . import signals  # noqa: F401
