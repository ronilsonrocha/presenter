from django.db import models


class TimeStampedModel(models.Model):
    """
    Modelo base abstrato nativo do Django (DRY).
    `abstract = True` evita criar uma tabela própria no banco e adiciona `created_at`
    e `updated_at` automaticamente em qualquer model que herdar desta classe.
    """

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
