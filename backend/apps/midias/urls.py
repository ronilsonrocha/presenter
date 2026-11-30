from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ImageAssetViewSet,
    ImageFolderViewSet,
    MusicTrackViewSet,
    PresentationAssetViewSet,
    VideoAssetViewSet,
)

router = DefaultRouter()
router.register('folders', ImageFolderViewSet, basename='image-folder')
router.register('images', ImageAssetViewSet, basename='image-asset')
router.register('presentations', PresentationAssetViewSet, basename='presentation-asset')
router.register('videos', VideoAssetViewSet, basename='video-asset')
router.register('musics', MusicTrackViewSet, basename='music-track')

urlpatterns = [
    path('', include(router.urls)),
]
