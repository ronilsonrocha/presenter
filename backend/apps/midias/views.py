from django.db.models import QuerySet
from rest_framework import filters, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated

from apps.accounts.models import User
from apps.accounts.permissions import IsChurchMember, IsSameChurchObject

from .models import ImageAsset, ImageFolder, MusicTrack, PresentationAsset, VideoAsset
from .serializers import (
    ImageAssetSerializer,
    ImageFolderSerializer,
    MusicTrackSerializer,
    PresentationAssetSerializer,
    VideoAssetSerializer,
)


class ChurchScopedMediaViewSet(viewsets.ModelViewSet):
    """
    ViewSet base DRY para acervos de mídia da igreja.
    Garante isolamento multi-tenant, autenticação e busca nativa (`SearchFilter`).
    """

    permission_classes = [IsAuthenticated, IsChurchMember, IsSameChurchObject]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [filters.SearchFilter]
    search_fields = ['title']
    model_class: type

    def get_queryset(self) -> QuerySet:
        user: User = self.request.user  # type: ignore[assignment]
        return self.model_class.objects.filter(church=user.church)  # type: ignore[attr-defined]

    def get_serializer_context(self) -> dict[str, object]:
        context = super().get_serializer_context()
        user: User = self.request.user  # type: ignore[assignment]
        context['church'] = user.church
        return context

    def perform_create(self, serializer) -> None:
        user: User = self.request.user  # type: ignore[assignment]
        serializer.save(church=user.church)


class ImageFolderViewSet(ChurchScopedMediaViewSet):
    model_class = ImageFolder
    serializer_class = ImageFolderSerializer
    search_fields = ['name']


class ImageAssetViewSet(ChurchScopedMediaViewSet):
    model_class = ImageAsset
    serializer_class = ImageAssetSerializer
    search_fields = ['title', 'folder__name']

    def get_queryset(self) -> QuerySet[ImageAsset]:
        queryset = super().get_queryset().select_related('folder')
        folder_param = self.request.query_params.get('folder')
        if folder_param:
            if folder_param.isdigit():
                queryset = queryset.filter(folder_id=int(folder_param))
            else:
                queryset = queryset.filter(folder__name__iexact=folder_param.strip())
        return queryset


class PresentationAssetViewSet(ChurchScopedMediaViewSet):
    model_class = PresentationAsset
    serializer_class = PresentationAssetSerializer


class VideoAssetViewSet(ChurchScopedMediaViewSet):
    model_class = VideoAsset
    serializer_class = VideoAssetSerializer


class MusicTrackViewSet(ChurchScopedMediaViewSet):
    model_class = MusicTrack
    serializer_class = MusicTrackSerializer
    search_fields = ['title', 'artist']
