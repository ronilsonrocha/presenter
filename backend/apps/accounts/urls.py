from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    ChurchDetailView,
    ChurchLoginView,
    ChurchSessionProfilesView,
    ConfirmPasswordTokenView,
    PreacherAdminViewSet,
    PreacherSelfPhotoView,
    ProfileTokenObtainPairView,
    RequestFirstAccessLinkView,
    RequestPasswordResetView,
)

# DefaultRouter nativo do DRF gera rotas REST completas para CRUD de pregadores:
# GET/POST /preachers/ e GET/PATCH/PUT/DELETE /preachers/<id>/
router = DefaultRouter()
router.register('preachers', PreacherAdminViewSet, basename='preacher')

urlpatterns = [
    path('church/login/', ChurchLoginView.as_view(), name='church-login'),
    path('church/profiles/', ChurchSessionProfilesView.as_view(), name='church-profiles'),
    path('church/', ChurchDetailView.as_view(), name='church-detail'),
    path('token/', ProfileTokenObtainPairView.as_view(), name='token-obtain-pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('me/photo/', PreacherSelfPhotoView.as_view(), name='preacher-self-photo'),
    path('password/change/', ChangePasswordView.as_view(), name='password-change'),
    path('password/first-access/', RequestFirstAccessLinkView.as_view(), name='password-first-access'),
    path('password/reset/', RequestPasswordResetView.as_view(), name='password-reset'),
    path('password/confirm/', ConfirmPasswordTokenView.as_view(), name='password-confirm'),
    path('', include(router.urls)),
]
