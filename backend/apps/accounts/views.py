from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import generics, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .church_session import create_church_token, resolve_church_from_header
from .models import Church, User
from .permissions import IsChurchAdmin, IsPreacherProfile, IsSameChurchObject
from .serializers import (
    ChangePasswordSerializer,
    ChurchLoginSerializer,
    ChurchSerializer,
    PreacherAdminSerializer,
    PreacherPublicSerializer,
    PreacherSelfPhotoSerializer,
    ProfileTokenObtainPairSerializer,
    SetPasswordFromTokenSerializer,
)

def _send_password_link_email(user: User, *, is_first_access: bool) -> None:
    """
    Gera token único nativo (`default_token_generator` + `urlsafe_base64_encode`)
    e envia o link para o e-mail individual do usuário via `send_mail`.
    """
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    frontend_url = (
        settings.CORS_ALLOWED_ORIGINS[0]
        if getattr(settings, 'CORS_ALLOWED_ORIGINS', None)
        else 'http://localhost:5173'
    )
    action_label = 'Criar senha (1º acesso)' if is_first_access else 'Redefinir senha'
    link = f'{frontend_url}/definir-senha?uid={uid}&token={token}'

    send_mail(
        subject=f'Church Presenter — {action_label}',
        message=(
            f'Olá, {user.get_full_name() or user.email}.\n\n'
            f'Acesse o link abaixo para {action_label.lower()} do seu perfil:\n{link}\n'
        ),
        from_email='nao-responder@churchpresenter.local',
        recipient_list=[user.email],
        fail_silently=False,
    )


def _active_preachers_for_church(church: Church):
    return User.objects.filter(
        church=church,
        role=User.Role.PREACHER,
        is_active=True,
    ).order_by('first_name', 'last_name', 'id')


def _active_admin_email_for_church(church: Church) -> str | None:
    admin_user = (
        User.objects.filter(
            church=church,
            role=User.Role.ADMIN,
            is_active=True,
        )
        .order_by('id')
        .first()
    )
    return admin_user.email if admin_user else None


class ChurchLoginView(APIView):
    """
    Etapa 1 do acesso SaaS: autentica a Igreja por e-mail + senha e retorna
    token assinado da sessão da igreja + dados da igreja + perfis públicos dos pregadores.
    """

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        serializer = ChurchLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = str(serializer.validated_data['email']).strip().lower()
        password = str(serializer.validated_data['password'])

        try:
            church = Church.objects.get(email__iexact=email, is_active=True)
        except Church.DoesNotExist:
            return Response(
                {'detail': 'E-mail ou senha da igreja inválidos.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not church.check_access_password(password):
            return Response(
                {'detail': 'E-mail ou senha da igreja inválidos.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        church_token = signing.dumps({'church_id': church.pk}, salt=CHURCH_TOKEN_SALT)
        profiles = _active_preachers_for_church(church)

        return Response(
            {
                'church_token': church_token,
                'admin_email': _active_admin_email_for_church(church),
                'church': ChurchSerializer(church, context={'request': request}).data,
                'profiles': PreacherPublicSerializer(
                    profiles,
                    many=True,
                    context={'request': request},
                ).data,
            }
        )


class ChurchSessionProfilesView(APIView):
    """
    Retorna os dados atualizados da igreja e a grade de perfis usando `X-Church-Token`
    (utilizado quando o usuário marcou "Permanecer conectado").
    """

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        church = _resolve_church_from_header(request)
        profiles = _active_preachers_for_church(church)
        return Response(
            {
                'admin_email': _active_admin_email_for_church(church),
                'church': ChurchSerializer(church, context={'request': request}).data,
                'profiles': PreacherPublicSerializer(
                    profiles,
                    many=True,
                    context={'request': request},
                ).data,
            }
        )


class ProfileTokenObtainPairView(TokenObtainPairView):
    """
    Etapa 2 do acesso: gera par de tokens JWT (`access` e `refresh`) para Admin ou Pregador
    usando `TokenObtainPairView` nativo do SimpleJWT.
    """

    serializer_class = ProfileTokenObtainPairSerializer


class ChurchDetailView(generics.RetrieveUpdateAPIView):
    """
    Permite ao Admin da igreja consultar e editar os dados cadastrais e imagem de fundo
    da própria igreja (`RetrieveUpdateAPIView` nativo do DRF).
    """

    serializer_class = ChurchSerializer
    permission_classes = [IsAuthenticated, IsChurchAdmin]

    def get_object(self) -> Church:
        user: User = self.request.user  # type: ignore[assignment]
        assert user.church is not None
        return user.church


class PreacherAdminViewSet(viewsets.ModelViewSet):
    """
    CRUD completo de pregadores da igreja restrito ao Admin (`ModelViewSet` nativo do DRF).
    Todo acesso é filtrado estritamente para `request.user.church`.
    """

    serializer_class = PreacherAdminSerializer
    permission_classes = [IsAuthenticated, IsChurchAdmin, IsSameChurchObject]

    def get_queryset(self):
        user: User = self.request.user  # type: ignore[assignment]
        return User.objects.filter(church=user.church, role=User.Role.PREACHER)

    def perform_create(self, serializer: PreacherAdminSerializer) -> None:
        user: User = self.request.user  # type: ignore[assignment]
        serializer.save(church=user.church)


class PreacherSelfPhotoView(generics.UpdateAPIView):
    """Permite ao próprio pregador autenticado atualizar ou remover sua foto de perfil."""

    serializer_class = PreacherSelfPhotoSerializer
    permission_classes = [IsAuthenticated, IsPreacherProfile]

    def get_object(self) -> User:
        return self.request.user  # type: ignore[return-value]


class ChangePasswordView(generics.GenericAPIView):
    """Troca autenticada de senha (Admin ou Pregador) exigindo senha atual + confirmação."""

    serializer_class = ChangePasswordSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        user: User = request.user  # type: ignore[assignment]
        serializer = self.get_serializer(data=request.data, context={'user': user})
        serializer.is_valid(raise_exception=True)

        user.set_password(str(serializer.validated_data['new_password']))
        user.save(update_fields=['password', 'updated_at'])
        return Response({'detail': 'Senha atualizada com sucesso.'})


class RequestFirstAccessLinkView(APIView):
    """
    Detecta automaticamente o 1º acesso de um pregador sem senha (`not has_usable_password()`)
    autorizado pelo `X-Church-Token` e envia o link de criação de senha ao e-mail dele.
    """

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        church = _resolve_church_from_header(request)
        preacher_id = request.data.get('preacher_id')
        if not preacher_id:
            return Response(
                {'detail': 'Informe o perfil do pregador.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            preacher = User.objects.get(
                pk=preacher_id,
                church=church,
                role=User.Role.PREACHER,
                is_active=True,
            )
        except User.DoesNotExist:
            return Response(
                {'detail': 'Perfil não encontrado nesta igreja.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if preacher.has_usable_password():
            return Response(
                {'detail': 'Este perfil já possui senha cadastrada.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        _send_password_link_email(preacher, is_first_access=True)
        return Response({'detail': 'Link de primeiro acesso enviado para o e-mail cadastrado.'})


class RequestPasswordResetView(APIView):
    """
    Envia link individual de redefinição de senha via e-mail (`default_token_generator`).
    Retorna resposta genérica para evitar enumeração de e-mails cadastrados.
    """

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        email = str(request.data.get('email', '')).strip().lower()
        preacher_id = request.data.get('preacher_id')
        is_admin = bool(request.data.get('is_admin', False))
        user: User | None = None

        if is_admin:
            church = _resolve_church_from_header(request)
            user = User.objects.filter(
                church=church,
                role=User.Role.ADMIN,
                is_active=True,
            ).first()
        elif preacher_id is not None:
            church = _resolve_church_from_header(request)
            user = User.objects.filter(pk=preacher_id, church=church, is_active=True).first()
        elif email:
            user = User.objects.filter(email__iexact=email, is_active=True).first()

        if user is not None:
            _send_password_link_email(user, is_first_access=not user.has_usable_password())

        return Response(
            {'detail': 'Se o cadastro existir, enviaremos um link de redefinição por e-mail.'}
        )


class ConfirmPasswordTokenView(generics.GenericAPIView):
    """
    Valida `uid` + `token` nativos do Django e grava a nova senha do perfil
    (usado tanto no 1º acesso quanto na redefinição por e-mail).
    """

    serializer_class = SetPasswordFromTokenSerializer
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        raw_uid = str(request.data.get('uid', ''))
        raw_token = str(request.data.get('token', ''))

        try:
            user_pk = force_str(urlsafe_base64_decode(raw_uid))
            user = User.objects.get(pk=user_pk, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {'detail': 'Link inválido ou expirado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, raw_token):
            return Response(
                {'detail': 'Link inválido ou expirado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data=request.data, context={'user': user})
        serializer.is_valid(raise_exception=True)

        user.set_password(str(serializer.validated_data['new_password']))
        user.save(update_fields=['password', 'updated_at'])
        return Response({'detail': 'Senha definida com sucesso.'})
