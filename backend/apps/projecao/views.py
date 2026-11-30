from django.db import transaction
from django.db.models import Max, QuerySet
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsChurchMember, IsSameChurchObject

from .models import ProjectionSettings, ProjectionState, ScheduleItem, SchedulePlan
from .realtime import broadcast_projection_snapshot
from .serializers import (
    ProjectionSettingsSerializer,
    ProjectionStateSerializer,
    ScheduleItemSerializer,
    SchedulePlanSerializer,
    ScheduleReorderSerializer,
)


class IsSameScheduleChurch(BasePermission):
    """Garante que itens de roteiro pertençam à mesma igreja do usuário autenticado."""

    def has_object_permission(self, request: Request, view: APIView, obj: object) -> bool:
        user = request.user
        if not isinstance(user, User) or user.church_id is None:
            return False
        if not isinstance(obj, ScheduleItem):
            return False
        return obj.schedule.church_id == user.church_id


class ProjectionSettingsView(generics.RetrieveUpdateAPIView):
    """
    Consulta e atualiza tipografia e fundos de projeção da igreja (`RetrieveUpdateAPIView`).
    Propaga alterações imediatamente via WebSocket para todas as telas conectadas.
    """

    serializer_class = ProjectionSettingsSerializer
    permission_classes = [IsAuthenticated, IsChurchMember]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self) -> ProjectionSettings:
        user: User = self.request.user  # type: ignore[assignment]
        obj, _ = ProjectionSettings.objects.get_or_create(church=user.church)
        return obj

    def perform_update(self, serializer: ProjectionSettingsSerializer) -> None:
        instance = serializer.save()
        broadcast_projection_snapshot(instance.church_id)


class ProjectionStateView(generics.RetrieveUpdateAPIView):
    """
    Consulta e atualiza o conteúdo ativo no telão da igreja, propagando via WebSocket.
    """

    serializer_class = ProjectionStateSerializer
    permission_classes = [IsAuthenticated, IsChurchMember]

    def get_object(self) -> ProjectionState:
        user: User = self.request.user  # type: ignore[assignment]
        obj, _ = ProjectionState.objects.get_or_create(church=user.church)
        return obj

    def perform_update(self, serializer: ProjectionStateSerializer) -> None:
        user: User = self.request.user  # type: ignore[assignment]
        instance = serializer.save(updated_by=user)
        broadcast_projection_snapshot(instance.church_id)


class ClearProjectionView(APIView):
    """Limpa imediatamente o telão da igreja e notifica telas conectadas via WebSocket."""

    permission_classes = [IsAuthenticated, IsChurchMember]

    def post(self, request: Request) -> Response:
        user: User = request.user  # type: ignore[assignment]
        assert user.church is not None
        state_obj, _ = ProjectionState.objects.get_or_create(church=user.church)
        state_obj.is_cleared = True
        state_obj.content_kind = ProjectionState.ContentKind.NONE
        state_obj.active_payload = {}
        state_obj.updated_by = user
        state_obj.save()
        broadcast_projection_snapshot(user.church.pk)
        return Response(ProjectionStateSerializer(state_obj).data)


class SchedulePlanViewSet(viewsets.ModelViewSet):
    """
    CRUD completo de roteiros de culto da igreja, além de actions nativas para
    adicionar itens (`/schedules/<id>/items/`) e reordenar a fila (`/schedules/<id>/reorder/`).
    """

    serializer_class = SchedulePlanSerializer
    permission_classes = [IsAuthenticated, IsChurchMember, IsSameChurchObject]

    def get_queryset(self) -> QuerySet[SchedulePlan]:
        user: User = self.request.user  # type: ignore[assignment]
        return SchedulePlan.objects.filter(church=user.church).prefetch_related('items')

    def perform_create(self, serializer: SchedulePlanSerializer) -> None:
        user: User = self.request.user  # type: ignore[assignment]
        serializer.save(church=user.church, created_by=user)

    @action(detail=True, methods=['post'], url_path='items')
    def add_item(self, request: Request, pk: str | None = None) -> Response:
        schedule = self.get_object()
        serializer = ScheduleItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if 'order' not in serializer.validated_data:
            max_order = schedule.items.aggregate(max_val=Max('order'))['max_val']
            next_order = (max_order + 1) if max_order is not None else 0
            item = serializer.save(schedule=schedule, order=next_order)
        else:
            item = serializer.save(schedule=schedule)

        return Response(ScheduleItemSerializer(item).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='reorder')
    def reorder_items(self, request: Request, pk: str | None = None) -> Response:
        schedule = self.get_object()
        serializer = ScheduleReorderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        item_ids: list[int] = serializer.validated_data['item_ids']
        existing_ids = set(schedule.items.values_list('id', flat=True))
        if set(item_ids) != existing_ids:
            return Response(
                {'detail': 'A lista de itens deve conter exatamente os IDs deste roteiro.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            items_by_id = {item.pk: item for item in schedule.items.all()}
            for position, item_id in enumerate(item_ids):
                item = items_by_id[item_id]
                item.order = position
            ScheduleItem.objects.bulk_update(list(items_by_id.values()), ['order'])

        schedule.refresh_from_db()
        return Response(SchedulePlanSerializer(schedule).data)


class ScheduleItemViewSet(viewsets.ModelViewSet):
    """Gerencia atualização e remoção individual de itens pertencentes aos roteiros da igreja."""

    serializer_class = ScheduleItemSerializer
    permission_classes = [IsAuthenticated, IsChurchMember, IsSameScheduleChurch]
    http_method_names = ['get', 'patch', 'put', 'delete', 'head', 'options']

    def get_queryset(self) -> QuerySet[ScheduleItem]:
        user: User = self.request.user  # type: ignore[assignment]
        return ScheduleItem.objects.filter(schedule__church=user.church).select_related('schedule')
