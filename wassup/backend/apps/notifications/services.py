"""Notification creation and real-time Channels dispatch services."""
import json

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.serializers.json import DjangoJSONEncoder

from .models import Notification
from .serializers import NotificationSerializer


def create_and_dispatch_notification(
    *,
    recipient,
    actor=None,
    notif_type: str = Notification.NotificationType.MESSAGE,
    title: str,
    body: str = "",
    conversation=None,
) -> Notification:
    """Create a notification row and push it in real time to the recipient's WS group."""
    notif = Notification.objects.create(
        recipient=recipient,
        actor=actor,
        type=notif_type,
        title=title[:160],
        body=body[:320],
        conversation=conversation,
    )

    channel_layer = get_channel_layer()
    if channel_layer:
        raw = NotificationSerializer(notif).data
        payload = json.loads(json.dumps(raw, cls=DjangoJSONEncoder))
        async_to_sync(channel_layer.group_send)(
            f"user_{recipient.id}",
            {
                "type": "chat.event",
                "event": "notification.new",
                "payload": payload,
            },
        )
    return notif
