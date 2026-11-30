from django.db.models import Q, QuerySet
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from rest_framework import filters, generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsChurchAdmin, IsChurchMember, IsSameChurchObject

from .models import BibleBook, BibleHistoryEntry, BibleVerse, BibleVersion, ChurchBibleVersion
from .serializers import (
    BibleBookSerializer,
    BibleHistoryEntrySerializer,
    BibleVerseSerializer,
    BibleVersionCatalogSerializer,
    BibleVersionImportSerializer,
    ChurchBibleVersionSerializer,
)


class ChurchBibleVersionListCreateView(APIView):
    """
    GET: lista as versões instaladas na igreja (Admin vê todas; Pregador apenas habilitadas).
    POST: Admin importa/cria uma nova versão personalizada para a igreja.
    """

    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsChurchAdmin()]
        return [IsAuthenticated(), IsChurchMember()]

    def get(self, request: Request) -> Response:
        user: User = request.user  # type: ignore[assignment]
        queryset = ChurchBibleVersion.objects.filter(church=user.church).select_related('version')
        enabled_only = request.query_params.get('enabled_only')
        if user.role != User.Role.ADMIN or enabled_only in ('1', 'true', 'True'):
            queryset = queryset.filter(is_enabled=True)
        serializer = ChurchBibleVersionSerializer(queryset, many=True)
        return Response(serializer.data)

    def post(self, request: Request) -> Response:
        user: User = request.user  # type: ignore[assignment]
        assert user.church is not None
        serializer = BibleVersionImportSerializer(
            data=request.data,
            context={'church': user.church, 'request': request},
        )
        serializer.is_valid(raise_exception=True)
        installation = serializer.save()
        return Response(
            ChurchBibleVersionSerializer(installation).data,
            status=status.HTTP_201_CREATED,
        )


class BibleVersionCatalogListView(generics.ListAPIView):
    """Lista versões do catálogo oficial do sistema disponíveis para download pela igreja."""

    serializer_class = BibleVersionCatalogSerializer
    permission_classes = [IsAuthenticated, IsChurchAdmin]

    def get_queryset(self) -> QuerySet[BibleVersion]:
        user: User = self.request.user  # type: ignore[assignment]
        installed_ids = ChurchBibleVersion.objects.filter(church=user.church).values_list(
            'version_id', flat=True
        )
        return BibleVersion.objects.filter(
            church__isnull=True,
            source=BibleVersion.Source.DOWNLOADED,
        ).exclude(pk__in=installed_ids)


class InstallCatalogBibleVersionView(APIView):
    """Permite ao Admin instalar na igreja uma versão disponível no catálogo do sistema."""

    permission_classes = [IsAuthenticated, IsChurchAdmin]

    def post(self, request: Request, version_id: int) -> Response:
        user: User = request.user  # type: ignore[assignment]
        version = get_object_or_404(BibleVersion, pk=version_id, church__isnull=True)
        installation, _ = ChurchBibleVersion.objects.get_or_create(
            church=user.church,
            version=version,
            defaults={'is_enabled': True},
        )
        return Response(
            ChurchBibleVersionSerializer(installation).data,
            status=status.HTTP_201_CREATED,
        )


class ChurchBibleVersionDetailView(APIView):
    """
    PATCH: habilita/desabilita uma versão da Bíblia para os pregadores da igreja.
    DELETE: desinstala a versão da igreja (e apaga versão customizada exclusiva da igreja).
    """

    permission_classes = [IsAuthenticated, IsChurchAdmin]

    def patch(self, request: Request, version_id: int) -> Response:
        user: User = request.user  # type: ignore[assignment]
        installation = get_object_or_404(
            ChurchBibleVersion.objects.select_related('version'),
            church=user.church,
            version_id=version_id,
        )
        raw_enabled = request.data.get('is_enabled')
        if raw_enabled is None:
            installation.is_enabled = not installation.is_enabled
        else:
            installation.is_enabled = bool(raw_enabled)
        installation.save(update_fields=['is_enabled', 'updated_at'])
        return Response(ChurchBibleVersionSerializer(installation).data)

    def delete(self, request: Request, version_id: int) -> Response:
        user: User = request.user  # type: ignore[assignment]
        installation = get_object_or_404(
            ChurchBibleVersion.objects.select_related('version'),
            church=user.church,
            version_id=version_id,
        )
        version = installation.version
        installation.delete()
        if version.church_id == user.church_id:
            version.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExportBibleVersionView(APIView):
    """Exporta em JSON os dados e versículos de uma versão instalada na igreja."""

    permission_classes = [IsAuthenticated, IsChurchMember]

    def get(self, request: Request, version_id: int) -> JsonResponse:
        user: User = request.user  # type: ignore[assignment]
        installation = get_object_or_404(
            ChurchBibleVersion.objects.select_related('version'),
            church=user.church,
            version_id=version_id,
        )
        version = installation.version
        verses = (
            BibleVerse.objects.filter(version=version)
            .select_related('book')
            .order_by('book__order', 'chapter', 'number')
        )
        books_map: dict[str, dict[str, object]] = {}
        for verse in verses:
            book_entry = books_map.setdefault(
                verse.book.name,
                {
                    'order': verse.book.order,
                    'name': verse.book.name,
                    'abbrev': verse.book.abbrev,
                    'testament': verse.book.testament,
                    'chapters': {},
                },
            )
            chapters = book_entry['chapters']
            assert isinstance(chapters, dict)
            chapters.setdefault(str(verse.chapter), []).append(
                {
                    'number': verse.number,
                    'text': verse.text,
                    'metric_badge': verse.metric_badge,
                }
            )

        payload = {
            'code': version.code,
            'name': version.name,
            'books': list(books_map.values()),
        }
        response = JsonResponse(payload, json_dumps_params={'ensure_ascii': False, 'indent': 2})
        response['Content-Disposition'] = (
            f'attachment; filename="{version.code.lower()}-biblia.json"'
        )
        return response


class BibleBookListView(generics.ListAPIView):
    """Lista os livros bíblicos com busca nativa via DRF `SearchFilter`."""

    queryset = BibleBook.objects.all()
    serializer_class = BibleBookSerializer
    permission_classes = [IsAuthenticated, IsChurchMember]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'abbrev']


class BibleVerseListView(generics.ListAPIView):
    """
    Consulta e pesquisa versículos por versão (`version=ACF`), livro (`book=id|nome`),
    capítulo (`chapter=1`) e texto livre (`search=luz`).
    """

    serializer_class = BibleVerseSerializer
    permission_classes = [IsAuthenticated, IsChurchMember]
    filter_backends = [filters.SearchFilter]
    search_fields = ['text', 'book__name']

    def get_queryset(self) -> QuerySet[BibleVerse]:
        user: User = self.request.user  # type: ignore[assignment]
        allowed_version_ids = ChurchBibleVersion.objects.filter(
            church=user.church,
            is_enabled=True,
        ).values_list('version_id', flat=True)
        # Fallback: se a igreja ainda não configurou versões, libera versões padrão globais.
        queryset = BibleVerse.objects.filter(
            Q(version_id__in=allowed_version_ids)
            | Q(version__church__isnull=True, version__source=BibleVersion.Source.BUILTIN)
        ).select_related('version', 'book')

        version_param = self.request.query_params.get('version')
        if version_param:
            queryset = queryset.filter(version__code__iexact=version_param.strip())

        book_param = self.request.query_params.get('book')
        if book_param:
            if book_param.isdigit():
                queryset = queryset.filter(book_id=int(book_param))
            else:
                queryset = queryset.filter(book__name__iexact=book_param.strip())

        chapter_param = self.request.query_params.get('chapter')
        if chapter_param and chapter_param.isdigit():
            queryset = queryset.filter(chapter=int(chapter_param))

        return queryset


class BibleHistoryViewSet(viewsets.ModelViewSet):
    """
    CRUD do histórico recente de versículos da igreja (criação, listagem, remoção e limpeza).
    """

    serializer_class = BibleHistoryEntrySerializer
    permission_classes = [IsAuthenticated, IsChurchMember, IsSameChurchObject]
    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    def get_queryset(self) -> QuerySet[BibleHistoryEntry]:
        user: User = self.request.user  # type: ignore[assignment]
        return BibleHistoryEntry.objects.filter(church=user.church).select_related('version', 'book')

    def get_serializer_context(self) -> dict[str, object]:
        context = super().get_serializer_context()
        user: User = self.request.user  # type: ignore[assignment]
        context['church'] = user.church
        return context

    def perform_create(self, serializer: BibleHistoryEntrySerializer) -> None:
        user: User = self.request.user  # type: ignore[assignment]
        serializer.save(church=user.church, user=user)

    @action(detail=False, methods=['delete'])
    def clear(self, request: Request) -> Response:
        self.get_queryset().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
