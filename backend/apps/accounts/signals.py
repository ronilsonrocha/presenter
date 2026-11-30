from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver

from .models import Church, User


@receiver(post_delete, sender=User)
def delete_user_photo_on_delete(sender: type[User], instance: User, **kwargs: object) -> None:
    """
    Signal nativo `post_delete`: remove o arquivo físico da foto do pregador do disco
    automaticamente quando o usuário é excluído (via API ou Django Admin).
    """
    if instance.photo:
        instance.photo.delete(save=False)


@receiver(pre_save, sender=User)
def delete_old_user_photo_on_replace(sender: type[User], instance: User, **kwargs: object) -> None:
    """Remove a foto anterior do disco quando o pregador altera ou limpa a própria foto."""
    if not instance.pk:
        return
    try:
        previous = User.objects.get(pk=instance.pk)
    except User.DoesNotExist:
        return
    if previous.photo and previous.photo != instance.photo:
        previous.photo.delete(save=False)


@receiver(pre_save, sender=Church)
def delete_old_church_background_on_replace(
    sender: type[Church],
    instance: Church,
    **kwargs: object,
) -> None:
    """Remove a imagem de fundo anterior do disco quando o Admin troca ou remove o fundo da igreja."""
    if not instance.pk:
        return
    try:
        previous = Church.objects.get(pk=instance.pk)
    except Church.DoesNotExist:
        return
    if previous.background_image and previous.background_image != instance.background_image:
        previous.background_image.delete(save=False)
