"""Helpers for creating and broadcasting real-time notifications."""

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import Notification
from .serializers import NotificationSerializer


def create_and_dispatch_notification(
    *,
    recipient,
    notification_type,
    title,
    message,
    link="",
):
    """Persist a Notification and push it to the recipient's WebSocket group."""
    if not recipient:
        return None

    notification = Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title[:160],
        message=message,
        link=link[:255],
    )
    payload = NotificationSerializer(notification).data
    try:
        channel_layer = get_channel_layer()
        if channel_layer is not None:
            async_to_sync(channel_layer.group_send)(
                f"user_notifications_{recipient.id}",
                {
                    "type": "notification_event",
                    "notification": payload,
                },
            )
    except Exception:
        # Real-time push should never break primary HTTP workflows
        pass
    return notification
