from django.apps import AppConfig


class BibliaConfig(AppConfig):
    """Configuração do app `biblia` (Versões bíblicas e consulta de versículos)."""

    name = 'apps.biblia'

    def ready(self) -> None:
        from . import signals  # noqa: F401
