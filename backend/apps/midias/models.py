from django.core.validators import FileExtensionValidator
from django.db import models

from apps.core.models import TimeStampedModel


class ImageFolder(TimeStampedModel):
    """Pasta organizacional para imagens do acervo da igreja."""

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='image_folders',
    )
    name = models.CharField(max_length=120)

    class Meta:
        ordering = ['name']
        verbose_name = 'Pasta de imagens'
        verbose_name_plural = 'Pastas de imagens'
        constraints = [
            models.UniqueConstraint(
                fields=['church', 'name'],
                name='unique_image_folder_per_church',
            ),
        ]

    def __str__(self) -> str:
        return self.name


class ImageAsset(TimeStampedModel):
    """Imagem salva no acervo compartilhado da igreja (espelha `ImageItem`)."""

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='images',
    )
    folder = models.ForeignKey(
        ImageFolder,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='images',
    )
    title = models.CharField(max_length=200)
    file = models.ImageField(upload_to='midias/images/', null=True, blank=True)
    preview_gradient = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Imagem'
        verbose_name_plural = 'Imagens'

    def __str__(self) -> str:
        return self.title


class PresentationAsset(TimeStampedModel):
    """Apresentação PDF salva no acervo compartilhado da igreja (espelha `PresentationItem`)."""

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='presentations',
    )
    title = models.CharField(max_length=200)
    file = models.FileField(
        upload_to='midias/presentations/',
        null=True,
        blank=True,
        validators=[FileExtensionValidator(allowed_extensions=['pdf'])],
    )
    accent_color = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Apresentação'
        verbose_name_plural = 'Apresentações'

    def __str__(self) -> str:
        return self.title


class VideoAsset(TimeStampedModel):
    """Vídeo salvo no acervo compartilhado da igreja (espelha `VideoItem`)."""

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='videos',
    )
    title = models.CharField(max_length=200)
    duration_seconds = models.PositiveIntegerField(default=0)
    file = models.FileField(
        upload_to='midias/videos/',
        null=True,
        blank=True,
        validators=[FileExtensionValidator(allowed_extensions=['mp4', 'webm', 'mov', 'm4v', 'mkv'])],
    )
    preview_gradient = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Vídeo'
        verbose_name_plural = 'Vídeos'

    def __str__(self) -> str:
        return self.title


class MusicTrack(TimeStampedModel):
    """Faixa de áudio salva no acervo compartilhado da igreja (espelha `MusicTrackItem`)."""

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='tracks',
    )
    title = models.CharField(max_length=200)
    artist = models.CharField(max_length=150, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    file = models.FileField(
        upload_to='midias/musics/',
        null=True,
        blank=True,
        validators=[
            FileExtensionValidator(allowed_extensions=['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'])
        ],
    )

    class Meta:
        ordering = ['title']
        verbose_name = 'Música'
        verbose_name_plural = 'Músicas'

    def __str__(self) -> str:
        return f'{self.title} — {self.artist}' if self.artist else self.title
