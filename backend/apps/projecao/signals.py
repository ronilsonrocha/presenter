from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver

from .models import ProjectionSettings

BG_IMAGE_FIELDS = ('default_bg_image', 'bible_bg_image')


@receiver(post_delete, sender=ProjectionSettings)
def delete_projection_backgrounds_on_delete(
    sender: type[ProjectionSettings],
    instance: ProjectionSettings,
    **kwargs: object,
) -> None:
    """Remove do disco imagens de fundo de projeção ao excluir configurações."""
    for field_name in BG_IMAGE_FIELDS:
        field = getattr(instance, field_name)
        if field:
            field.delete(save=False)


@receiver(pre_save, sender=ProjectionSettings)
def delete_old_projection_backgrounds_on_replace(
    sender: type[ProjectionSettings],
    instance: ProjectionSettings,
    **kwargs: object,
) -> None:
    """Remove imagens de fundo antigas quando o usuário troca ou limpa o plano de fundo."""
    if not instance.pk:
        return
    try:
        previous = ProjectionSettings.objects.get(pk=instance.pk)
    except ProjectionSettings.DoesNotExist:
        return
    for field_name in BG_IMAGE_FIELDS:
        old_file = getattr(previous, field_name)
        new_file = getattr(instance, field_name)
        if old_file and old_file != new_file:
            old_file.delete(save=False)
