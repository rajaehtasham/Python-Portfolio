"""Root WebSocket URL routing for Wassup."""
from apps.messaging.routing import websocket_urlpatterns as messaging_ws_urlpatterns

websocket_urlpatterns = [
    *messaging_ws_urlpatterns,
]
