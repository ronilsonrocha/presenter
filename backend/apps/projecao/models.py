from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel


class ProjectionSettings(TimeStampedModel):
    """
    Configurações visuais de projeção da igreja (tipografia + Fundo Padrão + Fundo da Bíblia),
    espelhando `ProjectionFontSettings` e `ProjectionBackground` do frontend.
    """

    class TextAlignment(models.TextChoices):
        LEFT = 'left', 'Esquerda'
        CENTER = 'center', 'Centralizado'
        RIGHT = 'right', 'Direita'

    class BackgroundKind(models.TextChoices):
        COLOR = 'color', 'Cor sólida'
        IMAGE = 'image', 'Imagem'

    church = models.OneToOneField(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='projection_settings',
    )

    # Tipografia
    font_family = models.CharField(
        max_length=150,
        default='Inter, system-ui, -apple-system, sans-serif',
    )
    font_size_scale = models.FloatField(default=4.8)
    text_color = models.CharField(max_length=20, default='#ffffff')
    is_bold = models.BooleanField(default=True)
    is_italic = models.BooleanField(default=False)
    is_underline = models.BooleanField(default=False)
    is_uppercase = models.BooleanField(default=False)
    text_align = models.CharField(
        max_length=10,
        choices=TextAlignment.choices,
        default=TextAlignment.CENTER,
    )
    has_shadow = models.BooleanField(default=True)

    # Fundo Padrão (tela limpa / descanso)
    default_bg_kind = models.CharField(
        max_length=10,
        choices=BackgroundKind.choices,
        default=BackgroundKind.COLOR,
    )
    default_bg_color = models.CharField(max_length=20, default='#0f172a')
    default_bg_image = models.ImageField(
        upload_to='projecao/backgrounds/',
        null=True,
        blank=True,
    )
    default_bg_image_name = models.CharField(max_length=200, blank=True)

    # Fundo da Bíblia
    bible_bg_kind = models.CharField(
        max_length=10,
        choices=BackgroundKind.choices,
        default=BackgroundKind.IMAGE,
    )
    bible_bg_color = models.CharField(max_length=20, default='#111827')
    bible_bg_image = models.ImageField(
        upload_to='projecao/backgrounds/',
        null=True,
        blank=True,
    )
    bible_bg_image_name = models.CharField(max_length=200, blank=True)

    class Meta:
        verbose_name = 'Configuração de projeção'
        verbose_name_plural = 'Configurações de projeção'

    def __str__(self) -> str:
        return f'Projeção — {self.church.name}'


class ProjectionState(TimeStampedModel):
    """
    Estado ao vivo atual do telão da igreja, sincronizado via REST e WebSockets.
    """

    class ContentKind(models.TextChoices):
        NONE = 'none', 'Limpo'
        BIBLE = 'bible', 'Bíblia'
        IMAGE = 'image', 'Imagem'
        PRESENTATION = 'presentation', 'Apresentação'
        VIDEO = 'video', 'Vídeo'

    church = models.OneToOneField(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='projection_state',
    )
    is_cleared = models.BooleanField(default=False)
    content_kind = models.CharField(
        max_length=20,
        choices=ContentKind.choices,
        default=ContentKind.NONE,
    )
    active_payload = models.JSONField(default=dict, blank=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='projection_updates',
    )

    class Meta:
        verbose_name = 'Estado da projeção'
        verbose_name_plural = 'Estados da projeção'

    def __str__(self) -> str:
        return f'{self.church.name}: {self.content_kind}'


class SchedulePlan(TimeStampedModel):
    """Roteiro nomeado de culto pertencente à igreja (espelha `SchedulePlan`)."""

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='schedules',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='schedules',
    )
    name = models.CharField(max_length=150)
    date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Roteiro de culto'
        verbose_name_plural = 'Roteiros de culto'

    def __str__(self) -> str:
        return f'{self.name} ({self.church.name})'


class ScheduleItem(TimeStampedModel):
    """Item ordenado do roteiro referenciando um versículo ou mídia (espelha `ScheduleItem`)."""

    class Kind(models.TextChoices):
        BIBLE = 'bible', 'Bíblia'
        IMAGE = 'image', 'Imagem'
        PRESENTATION = 'presentation', 'Apresentação'
        VIDEO = 'video', 'Vídeo'
        MUSIC = 'music', 'Música'

    schedule = models.ForeignKey(
        SchedulePlan,
        on_delete=models.CASCADE,
        related_name='items',
    )
    order = models.PositiveIntegerField(default=0)
    kind = models.CharField(max_length=20, choices=Kind.choices)
    target_id = models.CharField(max_length=64)
    title = models.CharField(max_length=200)
    subtitle = models.CharField(max_length=200, blank=True)
    bible_version = models.CharField(max_length=16, blank=True)
    bible_verse_number = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Item do roteiro'
        verbose_name_plural = 'Itens do roteiro'

    def __str__(self) -> str:
        return f'{self.order}. [{self.kind}] {self.title}'
