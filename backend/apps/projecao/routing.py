from django.urls import path

from .consumers import ProjectionConsumer

websocket_urlpatterns = [
    path('ws/projecao/', ProjectionConsumer.as_asgi()),
]
