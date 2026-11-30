from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

from apps.core.models import TimeStampedModel


class Church(TimeStampedModel):
    """
    Representa uma Igreja (tenant SaaS) cadastrada no sistema.
    Armazena dados institucionais, imagem de fundo da tela de perfis e senha de acesso
    da conta da igreja utilizando os hashers nativos do Django (`make_password`/`check_password`).
    """

    name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    access_password = models.CharField(max_length=128)
    street = models.CharField(max_length=150, blank=True)
    number = models.CharField(max_length=20, blank=True)
    reference_point = models.CharField(max_length=150, blank=True)
    city = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    pastor_lead = models.CharField(max_length=150, blank=True)
    plan_label = models.CharField(max_length=80, default='Plano Igreja Pro')
    background_image = models.ImageField(
        upload_to='churches/backgrounds/',
        null=True,
        blank=True,
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'Igreja'
        verbose_name_plural = 'Igrejas'

    def set_access_password(self, raw_password: str) -> None:
        self.access_password = make_password(raw_password)

    def check_access_password(self, raw_password: str) -> bool:
        return check_password(raw_password, self.access_password)

    def __str__(self) -> str:
        return self.name


class UserManager(BaseUserManager['User']):
    """
    Manager customizado nativo (herda BaseUserManager) para autenticar usuários por `email`
    em vez de `username`, mantendo compatibilidade com `createsuperuser` e testes.
    """

    use_in_migrations = True

    def _create_user(self, email: str, password: str | None, **extra_fields: object) -> 'User':
        if not email:
            raise ValueError('O e-mail é obrigatório.')
        normalized_email = self.normalize_email(email).lower()
        user = self.model(email=normalized_email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            # Recurso nativo do Django: marca o perfil para 1º acesso sem expor senha temporária
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_user(
        self,
        email: str,
        password: str | None = None,
        **extra_fields: object,
    ) -> 'User':
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(
        self,
        email: str,
        password: str | None = None,
        **extra_fields: object,
    ) -> 'User':
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superusuário precisa ter is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superusuário precisa ter is_superuser=True.')

        return self._create_user(email, password, **extra_fields)


class User(AbstractUser, TimeStampedModel):
    """
    Usuário customizado do sistema (herda AbstractUser nativo).
    Autentica por `email` (sem exigir `username`) e representa tanto o Admin da Igreja
    quanto cada Pregador com dados pessoais, endereço residencial completo e foto própria.
    """

    class Role(models.TextChoices):
        ADMIN = 'admin', 'Administrador'
        PREACHER = 'preacher', 'Pregador'

    class Gender(models.TextChoices):
        MALE = 'Masculino', 'Masculino'
        FEMALE = 'Feminino', 'Feminino'

    username = None  # Remove a obrigatoriedade de username; login único por e-mail
    email = models.EmailField(unique=True)

    church = models.ForeignKey(
        Church,
        on_delete=models.CASCADE,
        related_name='users',
        null=True,
        blank=True,
    )
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.PREACHER)
    role_label = models.CharField(max_length=80, default='Pregador')
    gender = models.CharField(max_length=20, choices=Gender.choices, default=Gender.MALE)
    age = models.PositiveSmallIntegerField(null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True)

    # Endereço residencial completo (espelha PreacherAddress do frontend)
    address_street = models.CharField(max_length=150, blank=True)
    address_number = models.CharField(max_length=20, blank=True)
    address_neighborhood = models.CharField(max_length=120, blank=True)
    address_postal_code = models.CharField(max_length=12, blank=True)
    address_city = models.CharField(max_length=120, blank=True)
    address_state = models.CharField(max_length=60, blank=True)
    address_country = models.CharField(max_length=80, default='Brasil', blank=True)
    address_reference = models.CharField(max_length=150, blank=True)

    avatar_color = models.CharField(max_length=20, default='#45586e')
    photo = models.ImageField(upload_to='accounts/preachers/photos/', null=True, blank=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    objects = UserManager()  # type: ignore[misc, assignment]

    class Meta:
        ordering = ['first_name', 'last_name']
        verbose_name = 'Usuário'
        verbose_name_plural = 'Usuários'

    def __str__(self) -> str:
        # `get_full_name()` é método nativo herdado de AbstractUser.
        return self.get_full_name() or self.email
