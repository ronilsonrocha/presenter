from django.apps import AppConfig


class MidiasConfig(AppConfig):
    """Configuração do app `midias` (Músicas, Vídeos, Imagens e PDFs da igreja)."""

    name = 'apps.midias'

    def ready(self) -> None:
        from .signals import register_media_signals

        register_media_signals()
