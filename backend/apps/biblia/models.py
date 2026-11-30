from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.core.models import TimeStampedModel


class BibleVersion(TimeStampedModel):
    """
    Versão bíblica disponível no sistema (`church=None` para catálogo padrão/baixável)
    ou importada exclusivamente por uma igreja (`church=<Church>`).
    """

    class Source(models.TextChoices):
        BUILTIN = 'builtin', 'Padrão do sistema'
        DOWNLOADED = 'downloaded', 'Catálogo para download'
        CUSTOM = 'custom', 'Importada pela igreja'

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='custom_bible_versions',
    )
    code = models.CharField(max_length=16)
    name = models.CharField(max_length=120)
    source = models.CharField(
        max_length=20,
        choices=Source.choices,
        default=Source.CUSTOM,
    )
    file = models.FileField(upload_to='biblia/versions/', null=True, blank=True)
    file_name = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['code']
        verbose_name = 'Versão da Bíblia'
        verbose_name_plural = 'Versões da Bíblia'
        constraints = [
            models.UniqueConstraint(
                fields=['code'],
                condition=Q(church__isnull=True),
                name='unique_global_bible_version_code',
            ),
            models.UniqueConstraint(
                fields=['church', 'code'],
                condition=Q(church__isnull=False),
                name='unique_church_bible_version_code',
            ),
        ]

    def save(self, *args: object, **kwargs: object) -> None:
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)  # type: ignore[arg-type]

    def __str__(self) -> str:
        return f'{self.code} — {self.name}'


class ChurchBibleVersion(TimeStampedModel):
    """
    Controla quais versões estão instaladas na igreja e habilitadas para os pregadores.
    """

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='bible_versions',
    )
    version = models.ForeignKey(
        BibleVersion,
        on_delete=models.CASCADE,
        related_name='church_installations',
    )
    is_enabled = models.BooleanField(default=True)

    class Meta:
        ordering = ['version__code']
        verbose_name = 'Versão instalada na igreja'
        verbose_name_plural = 'Versões instaladas na igreja'
        constraints = [
            models.UniqueConstraint(
                fields=['church', 'version'],
                name='unique_church_bible_installation',
            ),
        ]

    def __str__(self) -> str:
        status = 'habilitada' if self.is_enabled else 'desabilitada'
        return f'{self.church.name}: {self.version.code} ({status})'


class BibleBook(models.Model):
    """Livro canônico da Bíblia compartilhado entre todas as versões."""

    class Testament(models.TextChoices):
        OLD = 'AT', 'Antigo Testamento'
        NEW = 'NT', 'Novo Testamento'

    order = models.PositiveSmallIntegerField(unique=True)
    name = models.CharField(max_length=80, unique=True)
    abbrev = models.CharField(max_length=16, unique=True)
    testament = models.CharField(max_length=2, choices=Testament.choices, default=Testament.OLD)
    chapters_count = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ['order']
        verbose_name = 'Livro da Bíblia'
        verbose_name_plural = 'Livros da Bíblia'

    def __str__(self) -> str:
        return self.name


class BibleVerse(models.Model):
    """Versículo indexado por versão, livro e capítulo para consulta e busca instantânea."""

    version = models.ForeignKey(
        BibleVersion,
        on_delete=models.CASCADE,
        related_name='verses',
    )
    book = models.ForeignKey(
        BibleBook,
        on_delete=models.CASCADE,
        related_name='verses',
    )
    chapter = models.PositiveSmallIntegerField()
    number = models.PositiveSmallIntegerField()
    text = models.TextField()
    metric_badge = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['book__order', 'chapter', 'number']
        verbose_name = 'Versículo'
        verbose_name_plural = 'Versículos'
        constraints = [
            models.UniqueConstraint(
                fields=['version', 'book', 'chapter', 'number'],
                name='unique_bible_verse_location',
            ),
        ]
        indexes = [
            models.Index(fields=['version', 'book', 'chapter', 'number']),
        ]

    def __str__(self) -> str:
        return f'{self.version.code} {self.book.name} {self.chapter}:{self.number}'


class BibleHistoryEntry(TimeStampedModel):
    """
    Histórico recente de versículos lidos/projetados na igreja,
    espelhando `BibleHistoryEntry` do frontend.
    """

    church = models.ForeignKey(
        'accounts.Church',
        on_delete=models.CASCADE,
        related_name='bible_history',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bible_history',
    )
    version = models.ForeignKey(
        BibleVersion,
        on_delete=models.CASCADE,
        related_name='history_entries',
    )
    book = models.ForeignKey(
        BibleBook,
        on_delete=models.CASCADE,
        related_name='history_entries',
    )
    chapter = models.PositiveSmallIntegerField()
    verse_number = models.PositiveSmallIntegerField()
    reference = models.CharField(max_length=120)
    text = models.TextField()

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Histórico bíblico'
        verbose_name_plural = 'Históricos bíblicos'

    def __str__(self) -> str:
        return f'{self.reference} ({self.version.code})'
