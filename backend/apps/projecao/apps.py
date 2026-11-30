from django.apps import AppConfig


class ProjecaoConfig(AppConfig):
    """Configuração do app `projecao` (Temas visuais, Roteiros e WebSockets)."""

    name = 'apps.projecao'

    def ready(self) -> None:
        from . import signals  # noqa: F401
