from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ClearProjectionView,
    ProjectionSettingsView,
    ProjectionStateView,
    ScheduleItemViewSet,
    SchedulePlanViewSet,
)

router = DefaultRouter()
router.register('schedules', SchedulePlanViewSet, basename='schedule-plan')
router.register('schedule-items', ScheduleItemViewSet, basename='schedule-item')

urlpatterns = [
    path('settings/', ProjectionSettingsView.as_view(), name='projection-settings'),
    path('state/', ProjectionStateView.as_view(), name='projection-state'),
    path('state/clear/', ClearProjectionView.as_view(), name='projection-state-clear'),
    path('', include(router.urls)),
]
