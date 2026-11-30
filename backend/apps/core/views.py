from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(_request: Request) -> Response:
    """
    Endpoint público de verificação da API (`GET /api/health/`).
    Usa @api_view e AllowAny nativos do DRF para liberar apenas esta rota pública.
    """
    return Response({'status': 'ok', 'database': 'sqlite'})
