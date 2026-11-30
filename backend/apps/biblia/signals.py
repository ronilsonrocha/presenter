from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import BibleVersion


@receiver(post_delete, sender=BibleVersion)
def delete_bible_version_file_on_delete(
    sender: type[BibleVersion],
    instance: BibleVersion,
    **kwargs: object,
) -> None:
    """Remove do disco o arquivo JSON importado quando a versão personalizada é excluída."""
    if instance.file:
        instance.file.delete(save=False)
