"""Messaging persistence and Channels broadcast services."""
import json

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.contacts.services import is_blocked_between
from apps.conversations.models import Conversation, ConversationParticipant

from .models import Message, MessageReceipt
from .serializers import MessageSerializer


def verify_conversation_access(user, conversation: Conversation) -> ConversationParticipant:
    """Verify the user is a member and no direct-chat block exists."""
    membership = ConversationParticipant.objects.filter(
        conversation=conversation,
        user=user,
    ).first()
    if not membership:
        raise PermissionDenied("You are not a member of this conversation.")

    if conversation.type == Conversation.ConversationType.DIRECT:
        other = (
            ConversationParticipant.objects.filter(conversation=conversation)
            .exclude(user=user)
            .select_related("user")
            .first()
        )
        if other and is_blocked_between(user, other.user):
            raise PermissionDenied("Messaging is blocked between you and this user.")
    return membership


@transaction.atomic
def create_message(
    *,
    conversation: Conversation,
    sender,
    content: str = "",
    reply_to_id=None,
    attachment=None,
    attachment_name: str = "",
    attachment_size: int = 0,
    attachment_type: str = "",
) -> Message:
    """Validate, persist, create receipts, and update conversation timestamps."""
    membership = verify_conversation_access(sender, conversation)

    cleaned_content = (content or "").strip()
    if not cleaned_content and not attachment:
        raise ValidationError({"content": "Message cannot be empty."})

    reply_obj = None
    if reply_to_id:
        reply_obj = Message.objects.filter(pk=reply_to_id, conversation=conversation).first()
        if not reply_obj:
            raise ValidationError({"reply_to": "Replied message was not found in this conversation."})

    now = timezone.now()
    message = Message.objects.create(
        conversation=conversation,
        sender=sender,
        content=cleaned_content,
        reply_to=reply_obj,
        attachment=attachment,
        attachment_name=attachment_name,
        attachment_size=attachment_size,
        attachment_type=attachment_type,
    )

    Conversation.objects.filter(pk=conversation.pk).update(last_message_at=now)
    ConversationParticipant.objects.filter(pk=membership.pk).update(last_read_at=now)

    other_participants = ConversationParticipant.objects.filter(conversation=conversation).exclude(
        user=sender
    )
    receipts = [
        MessageReceipt(
            message=message,
            user_id=p.user_id,
            delivered_at=now if p.user.is_online else None,
        )
        for p in other_participants.select_related("user")
    ]
    if receipts:
        MessageReceipt.objects.bulk_create(receipts)

    return Message.objects.select_related("sender", "reply_to__sender").prefetch_related(
        "reactions", "receipts"
    ).get(pk=message.pk)


@transaction.atomic
def mark_conversation_read(conversation: Conversation, user):
    """Mark all messages from other senders in a conversation as read."""
    membership = verify_conversation_access(user, conversation)
    now = timezone.now()
    ConversationParticipant.objects.filter(pk=membership.pk).update(last_read_at=now)

    MessageReceipt.objects.filter(
        message__conversation=conversation,
        user=user,
        read_at__isnull=True,
    ).update(read_at=now, delivered_at=now)
    return now


def mark_pending_deliveries_for_user(user) -> list[str]:
    """Mark undelivered receipts for a newly online user and return affected conversation IDs."""
    now = timezone.now()
    pending = MessageReceipt.objects.filter(
        user=user,
        delivered_at__isnull=True,
    ).select_related("message")
    conv_ids = list({str(r.message.conversation_id) for r in pending})
    if conv_ids:
        MessageReceipt.objects.filter(user=user, delivered_at__isnull=True).update(delivered_at=now)
    return conv_ids


def serialize_message_payload(message: Message, request=None) -> dict:
    """Serialize a message into a pure JSON-safe dict for REST, Redis, or WebSocket."""
    raw = MessageSerializer(message, context={"request": request}).data
    return json.loads(json.dumps(raw, cls=DjangoJSONEncoder))


def broadcast_message_event(conversation_id, event_type: str, payload: dict) -> None:
    """Broadcast a real-time messaging event to the conversation group."""
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    async_to_sync(channel_layer.group_send)(
        f"conv_{conversation_id}",
        {
            "type": "chat.event",
            "event": event_type,
            "payload": payload,
        },
    )
