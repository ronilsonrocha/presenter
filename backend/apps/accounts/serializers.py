import re

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .church_session import resolve_church_from_header
from .models import Church, User


class ChurchSerializer(serializers.ModelSerializer):
    """
    Serializer institucional da Igreja (`Dados da Igreja`).
    Expõe dados cadastrais e imagem de fundo sem jamais retornar `access_password`.
    """

    class Meta:
        model = Church
        fields = [
            'id',
            'name',
            'email',
            'street',
            'number',
            'reference_point',
            'city',
            'phone',
            'pastor_lead',
            'plan_label',
            'background_image',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'plan_label', 'created_at', 'updated_at']


class PreacherAddressSerializer(serializers.Serializer):
    """
    Serializer aninhado para o endereço residencial completo do pregador.
    Todos os campos são obrigatórios, exceto `reference_point` (regra espelhada do frontend).
    """

    street = serializers.CharField(source='address_street', max_length=150)
    number = serializers.CharField(source='address_number', max_length=20)
    neighborhood = serializers.CharField(source='address_neighborhood', max_length=120)
    postal_code = serializers.CharField(source='address_postal_code', max_length=12)
    city = serializers.CharField(source='address_city', max_length=120)
    state = serializers.CharField(source='address_state', max_length=60)
    country = serializers.CharField(source='address_country', max_length=80)
    reference_point = serializers.CharField(
        source='address_reference',
        max_length=150,
        required=False,
        allow_blank=True,
        default='',
    )

    def validate_postal_code(self, value: str) -> str:
        digits = re.sub(r'\D', '', value)
        if len(digits) == 8:
            return f'{digits[:5]}-{digits[5:]}'
        if not value.strip():
            raise serializers.ValidationError('O CEP é obrigatório.')
        return value.strip()


class PreacherPublicSerializer(serializers.ModelSerializer):
    """
    Serializer enxuto para a tela pública de seleção de perfis (estilo Netflix).
    Usa `get_full_name` nativo do `AbstractUser` e oculta endereço, telefone, e-mail e senha.
    """

    name = serializers.CharField(source='get_full_name', read_only=True)
    has_password = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'name',
            'role_label',
            'avatar_color',
            'photo',
            'has_password',
        ]

    def get_has_password(self, obj: User) -> bool:
        return obj.has_usable_password()


class PreacherAdminSerializer(serializers.ModelSerializer):
    """
    Serializer completo usado pelo Admin da igreja para cadastrar, listar e editar pregadores.
    Usa `UniqueValidator` nativo do DRF para e-mail único case-insensitive e cria novos
    pregadores com `set_unusable_password()` para acionar o 1º acesso via e-mail.
    """

    name = serializers.CharField(source='get_full_name', read_only=True)
    has_password = serializers.SerializerMethodField()
    email = serializers.EmailField(
        validators=[
            UniqueValidator(
                queryset=User.objects.all(),
                lookup='iexact',
                message='Já existe um usuário cadastrado com este e-mail.',
            )
        ]
    )
    first_name = serializers.CharField(max_length=150, required=True, allow_blank=False)
    last_name = serializers.CharField(max_length=150, required=True, allow_blank=False)
    phone = serializers.CharField(max_length=30, required=True, allow_blank=False)
    role_label = serializers.CharField(max_length=80, required=True, allow_blank=False)
    gender = serializers.ChoiceField(choices=User.Gender.choices, required=True)
    age = serializers.IntegerField(min_value=1, max_value=130, required=True)
    address = PreacherAddressSerializer(source='*', required=True)

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'name',
            'email',
            'phone',
            'role_label',
            'gender',
            'age',
            'address',
            'avatar_color',
            'photo',
            'has_password',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'photo', 'has_password', 'created_at', 'updated_at']

    def get_has_password(self, obj: User) -> bool:
        return obj.has_usable_password()

    def validate_email(self, value: str) -> str:
        return value.strip().lower()

    def create(self, validated_data: dict[str, object]) -> User:
        # `source='*'` coloca os campos de endereço diretamente em `validated_data`.
        validated_data['role'] = User.Role.PREACHER
        email = str(validated_data.pop('email'))
        return User.objects.create_user(email=email, password=None, **validated_data)

    def update(self, instance: User, validated_data: dict[str, object]) -> User:
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class PreacherSelfPhotoSerializer(serializers.ModelSerializer):
    """
    Serializer exclusivo para o próprio pregador atualizar ou remover sua foto de perfil.
    """

    class Meta:
        model = User
        fields = ['id', 'photo']
        read_only_fields = ['id']


class PasswordConfirmBaseSerializer(serializers.Serializer):
    """
    Base reutilizável (DRY) para fluxos de definição/troca de senha validando
    `new_password == confirm_password` com os validadores nativos do Django.
    """

    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        new_password = str(attrs.get('new_password', ''))
        confirm_password = str(attrs.get('confirm_password', ''))

        if new_password != confirm_password:
            raise serializers.ValidationError(
                {'confirm_password': 'A confirmação da nova senha não confere.'}
            )

        user = self.context.get('user')
        validate_password(new_password, user=user)
        return attrs


class ChangePasswordSerializer(PasswordConfirmBaseSerializer):
    """
    Serializer com 3 campos (`current_password`, `new_password`, `confirm_password`)
    para troca de senha autenticada de Admin ou Pregador.
    """

    current_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_current_password(self, value: str) -> str:
        user: User | None = self.context.get('user')
        if user is None or not user.check_password(value):
            raise serializers.ValidationError('A senha atual não confere.')
        return value


class SetPasswordFromTokenSerializer(PasswordConfirmBaseSerializer):
    """Serializer usado ao criar a senha no 1º acesso ou redefinir senha via link por e-mail."""

    uid = serializers.CharField()
    token = serializers.CharField()


class ChurchLoginSerializer(serializers.Serializer):
    """Valida as credenciais iniciais da conta da Igreja (Etapa 1 do login SaaS)."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    stay_connected = serializers.BooleanField(default=False, required=False)


class ProfileTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Estende o `TokenObtainPairSerializer` nativo do SimpleJWT para incluir os dados
    seguros do perfil autenticado (Admin ou Pregador) na resposta de login.
    Aceita `email` + `password` diretamente ou `profile_id` / `is_admin` com `X-Church-Token`.
    """

    profile_id = serializers.IntegerField(required=False, write_only=True)
    is_admin = serializers.BooleanField(required=False, default=False, write_only=True)

    def __init__(self, *args: object, **kwargs: object) -> None:
        super().__init__(*args, **kwargs)  # type: ignore[arg-type]
        self.fields[self.username_field].required = False

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        raw_profile_id = attrs.pop('profile_id', None)
        is_admin = bool(attrs.pop('is_admin', False))

        if not attrs.get(self.username_field):
            request = self.context.get('request')
            if request is None:
                raise AuthenticationFailed('Credenciais inválidas.')
            church = resolve_church_from_header(request)
            if is_admin:
                target_user = User.objects.filter(
                    church=church,
                    role=User.Role.ADMIN,
                    is_active=True,
                ).first()
            elif raw_profile_id is not None:
                target_user = User.objects.filter(
                    pk=raw_profile_id,
                    church=church,
                    role=User.Role.PREACHER,
                    is_active=True,
                ).first()
            else:
                target_user = None

            if target_user is None:
                raise AuthenticationFailed('Perfil ou senha inválidos.')
            attrs[self.username_field] = target_user.email

        data = super().validate(attrs)
        user: User = self.user  # type: ignore[assignment]
        data['user'] = {
            'id': user.pk,
            'email': user.email,
            'name': user.get_full_name() or user.email,
            'role': user.role,
            'role_label': user.role_label,
            'church_id': user.church_id,
            'photo': user.photo.url if user.photo else None,
        }
        return data

