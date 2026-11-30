from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BibleBookListView,
    BibleHistoryViewSet,
    BibleVerseListView,
    BibleVersionCatalogListView,
    ChurchBibleVersionDetailView,
    ChurchBibleVersionListCreateView,
    ExportBibleVersionView,
    InstallCatalogBibleVersionView,
)

router = DefaultRouter()
router.register('history', BibleHistoryViewSet, basename='bible-history')

urlpatterns = [
    path('versions/', ChurchBibleVersionListCreateView.as_view(), name='bible-version-list'),
    path('versions/catalog/', BibleVersionCatalogListView.as_view(), name='bible-version-catalog'),
    path(
        'versions/<int:version_id>/install/',
        InstallCatalogBibleVersionView.as_view(),
        name='bible-version-install',
    ),
    path(
        'versions/<int:version_id>/export/',
        ExportBibleVersionView.as_view(),
        name='bible-version-export',
    ),
    path(
        'versions/<int:version_id>/',
        ChurchBibleVersionDetailView.as_view(),
        name='bible-version-detail',
    ),
    path('books/', BibleBookListView.as_view(), name='bible-book-list'),
    path('verses/', BibleVerseListView.as_view(), name='bible-verse-list'),
    path('', include(router.urls)),
]
