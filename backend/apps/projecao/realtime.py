from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import ProjectionSettings, ProjectionState
from .serializers import ProjectionSettingsSerializer, ProjectionStateSerializer


def projection_group_name(church_id: int) -> str:
    """Nome único do grupo Channels isolado por igreja (tenant)."""
    return f'projection_church_{church_id}'


def build_projection_snapshot(church_id: int) -> dict[str, object]:
    """Monta o snapshot completo (estado atual + tipografia/fundos) da projeção da igreja."""
    state_obj, _ = ProjectionState.objects.get_or_create(church_id=church_id)
    settings_obj, _ = ProjectionSettings.objects.get_or_create(church_id=church_id)
    return {
        'state': ProjectionStateSerializer(state_obj).data,
        'settings': ProjectionSettingsSerializer(settings_obj).data,
    }


def broadcast_projection_snapshot(church_id: int) -> None:
    """Envia o estado atualizado da projeção para todas as telas conectadas da igreja."""
    channel_layer = get_channel_layer()
    if channel_layer is None:
        return
    snapshot = build_projection_snapshot(church_id)
    async_to_sync(channel_layer.group_send)(
        projection_group_name(church_id),
        {
            'type': 'projection.snapshot',
            'data': snapshot,
        },
    )
