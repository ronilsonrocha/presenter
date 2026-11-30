from django.db.models.signals import post_delete, pre_save

from .models import ImageAsset, MusicTrack, PresentationAsset, VideoAsset

MEDIA_MODELS_WITH_FILE = (ImageAsset, PresentationAsset, VideoAsset, MusicTrack)


def delete_media_file_on_delete(sender: type, instance: object, **kwargs: object) -> None:
    """Signal `post_delete`: remove o arquivo físico do disco ao excluir uma mídia."""
    file_field = getattr(instance, 'file', None)
    if file_field:
        file_field.delete(save=False)


def delete_old_media_file_on_replace(sender: type, instance: object, **kwargs: object) -> None:
    """Signal `pre_save`: remove o arquivo anterior do disco quando o upload é substituído."""
    pk = getattr(instance, 'pk', None)
    if not pk:
        return
    try:
        previous = sender.objects.get(pk=pk)  # type: ignore[attr-defined]
    except sender.DoesNotExist:  # type: ignore[attr-defined]
        return
    previous_file = getattr(previous, 'file', None)
    current_file = getattr(instance, 'file', None)
    if previous_file and previous_file != current_file:
        previous_file.delete(save=False)


def register_media_signals() -> None:
    for model_cls in MEDIA_MODELS_WITH_FILE:
        post_delete.connect(delete_media_file_on_delete, sender=model_cls, weak=False)
        pre_save.connect(delete_old_media_file_on_replace, sender=model_cls, weak=False)
