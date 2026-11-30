from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken

from apps.accounts.models import User

from .models import ProjectionState
from .realtime import build_projection_snapshot, projection_group_name


@database_sync_to_async
def _authenticate_jwt_user(raw_token: str) -> User | None:
    if not raw_token:
        return None
    try:
        token = AccessToken(raw_token)  # type: ignore[arg-type]
    except TokenError:
        return None
    user_id = token.get('user_id')
    if not user_id:
        return None
    return (
        User.objects.select_related('church')
        .filter(pk=user_id, is_active=True, church__isnull=False)
        .first()
    )


@database_sync_to_async
def _update_projection_state(
    church_id: int,
    user_id: int,
    *,
    is_cleared: bool,
    content_kind: str,
    active_payload: dict[str, object],
) -> dict[str, object]:
    state_obj, _ = ProjectionState.objects.get_or_create(church_id=church_id)
    state_obj.is_cleared = is_cleared
    state_obj.content_kind = content_kind
    state_obj.active_payload = active_payload
    state_obj.updated_by_id = user_id
    state_obj.save()
    return build_projection_snapshot(church_id)


class ProjectionConsumer(AsyncJsonWebsocketConsumer):
    """
    Consumer WebSocket em tempo real (`AsyncJsonWebsocketConsumer` nativo do Channels).
    Conecta operador e tela de projeção da mesma igreja usando token JWT na query string (`?token=...`).
    """

    church_id: int | None = None
    user_id: int | None = None
    group_name: str | None = None

    async def connect(self) -> None:
        query_params = parse_qs(self.scope.get('query_string', b'').decode('utf-8'))
        raw_token = query_params.get('token', [''])[0]
        user = await _authenticate_jwt_user(raw_token)

        if user is None or user.church_id is None:
            await self.close(code=4401)
            return

        self.user_id = user.pk
        self.church_id = user.church_id
        self.group_name = projection_group_name(self.church_id)

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        snapshot = await database_sync_to_async(build_projection_snapshot)(self.church_id)
        await self.send_json({'type': 'projection.snapshot', 'data': snapshot})

    async def disconnect(self, code: int) -> None:
        if self.group_name is not None:
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content: dict[str, object], **kwargs: object) -> None:
        if self.church_id is None or self.user_id is None or self.group_name is None:
            return

        action = str(content.get('action', '')).strip()
        if action == 'ping':
            await self.send_json({'type': 'pong'})
            return

        if action == 'clear':
            snapshot = await _update_projection_state(
                self.church_id,
                self.user_id,
                is_cleared=True,
                content_kind=ProjectionState.ContentKind.NONE,
                active_payload={},
            )
            await self.channel_layer.group_send(
                self.group_name,
                {'type': 'projection.snapshot', 'data': snapshot},
            )
            return

        if action == 'project':
            raw_kind = str(content.get('content_kind', ProjectionState.ContentKind.NONE))
            if raw_kind not in ProjectionState.ContentKind.values:
                await self.send_json({'type': 'error', 'detail': 'Tipo de conteúdo inválido.'})
                return
            raw_payload = content.get('active_payload')
            payload = raw_payload if isinstance(raw_payload, dict) else {}
            snapshot = await _update_projection_state(
                self.church_id,
                self.user_id,
                is_cleared=False,
                content_kind=raw_kind,
                active_payload=payload,
            )
            await self.channel_layer.group_send(
                self.group_name,
                {'type': 'projection.snapshot', 'data': snapshot},
            )

    async def projection_snapshot(self, event: dict[str, object]) -> None:
        await self.send_json({'type': 'projection.snapshot', 'data': event['data']})
