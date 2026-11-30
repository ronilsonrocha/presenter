from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView

from .models import User


class IsChurchAdmin(BasePermission):
    """
    Permissão nativa DRF (BasePermission): libera acesso apenas ao Administrador
    autenticado vinculado a uma igreja.
    """

    message = 'Apenas o administrador da igreja tem permissão para esta ação.'

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and isinstance(user, User)
            and user.role == User.Role.ADMIN
            and user.church_id is not None
        )


class IsPreacherProfile(BasePermission):
    """
    Libera atualização de foto pessoal apenas para perfis de Pregador
    (o Admin representa a igreja e não possui foto própria).
    """

    message = 'Apenas perfis de pregador possuem foto pessoal.'

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and isinstance(user, User)
            and user.role == User.Role.PREACHER
        )


class IsChurchMember(BasePermission):
    """
    Libera acesso para qualquer usuário autenticado (Admin ou Pregador)
    vinculado a uma igreja ativa.
    """

    message = 'É necessário estar vinculado a uma igreja ativa para acessar este recurso.'

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and isinstance(user, User)
            and user.church_id is not None
        )


class IsSameChurchObject(BasePermission):
    """
    Garante isolamento multi-tenant: nenhum usuário visualiza, edita ou exclui
    registros pertencentes a outra igreja.
    """

    def has_object_permission(self, request: Request, view: APIView, obj: object) -> bool:
        user = request.user
        if not isinstance(user, User) or user.church_id is None:
            return False
        obj_church_id = getattr(obj, 'church_id', None)
        return obj_church_id is not None and obj_church_id == user.church_id
