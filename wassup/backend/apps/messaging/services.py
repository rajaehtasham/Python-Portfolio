"""Messaging persistence, edits, deletes, reactions, and Channels broadcast services."""
import json

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.contacts.services import is_blocked_between
from apps.conversations.models import Conversation, ConversationParticipant
from apps.notifications.models import Notification
from apps.notifications.services import create_and_dispatch_notification

from .models import Message, MessageReaction, MessageReceipt
from .serializers import MessageSerializer
from .validators import validate_chat_attachment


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
) -> Message:
    """Validate, persist, create receipts, dispatch notifications, and update timestamps."""
    membership = verify_conversation_access(sender, conversation)

    cleaned_content = (content or "").strip()
    att_type = ""
    att_name = ""
    att_size = 0
    if attachment is not None:
        att_type, att_name, att_size = validate_chat_attachment(attachment)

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
        attachment_name=att_name,
        attachment_size=att_size,
        attachment_type=att_type,
    )

    Conversation.objects.filter(pk=conversation.pk).update(last_message_at=now)
    ConversationParticipant.objects.filter(pk=membership.pk).update(last_read_at=now)

    other_participants = list(
        ConversationParticipant.objects.filter(conversation=conversation)
        .exclude(user=sender)
        .select_related("user")
    )
    receipts = [
        MessageReceipt(
            message=message,
            user_id=p.user_id,
            delivered_at=now if p.user.is_online else None,
        )
        for p in other_participants
    ]
    if receipts:
        MessageReceipt.objects.bulk_create(receipts)

    preview_body = cleaned_content or f"Sent an attachment: {att_name}"
    title = (
        f"{sender.full_display_name} in {conversation.name}"
        if conversation.type == Conversation.ConversationType.GROUP
        else f"New message from {sender.full_display_name}"
    )
    for participant in other_participants:
        if not participant.is_muted and not participant.is_archived:
            create_and_dispatch_notification(
                recipient=participant.user,
                actor=sender,
                notif_type=Notification.NotificationType.MESSAGE,
                title=title,
                body=preview_body,
                conversation=conversation,
            )

    return Message.objects.select_related("sender", "reply_to__sender").prefetch_related(
        "reactions", "receipts"
    ).get(pk=message.pk)


def edit_message(message: Message, user, new_content: str) -> Message:
    """Allow message sender to edit a non-deleted message."""
    if message.sender_id != user.id:
        raise PermissionDenied("You can only edit your own messages.")
    if message.is_deleted:
        raise ValidationError({"content": "Cannot edit a deleted message."})
    cleaned = (new_content or "").strip()
    if not cleaned:
        raise ValidationError({"content": "Message content cannot be empty."})

    message.content = cleaned
    message.is_edited = True
    message.save(update_fields=["content", "is_edited", "updated_at"])
    return Message.objects.select_related("sender", "reply_to__sender").prefetch_related(
        "reactions", "receipts"
    ).get(pk=message.pk)


def soft_delete_message(message: Message, user) -> Message:
    """Soft-delete a message owned by the requesting user."""
    if message.sender_id != user.id:
        raise PermissionDenied("You can only delete your own messages.")
    message.is_deleted = True
    message.content = ""
    if message.attachment:
        message.attachment.delete(save=False)
        message.attachment = None
        message.attachment_name = ""
        message.attachment_size = 0
        message.attachment_type = ""
    message.save()
    return Message.objects.select_related("sender", "reply_to__sender").prefetch_related(
        "reactions", "receipts"
    ).get(pk=message.pk)


@transaction.atomic
def toggle_message_reaction(message: Message, user, emoji: str) -> Message:
    """Toggle an emoji reaction on a message."""
    verify_conversation_access(user, message.conversation)
    cleaned_emoji = (emoji or "").strip()
    if not cleaned_emoji or len(cleaned_emoji) > 16:
        raise ValidationError({"emoji": "Provide a valid emoji."})
    if message.is_deleted:
        raise ValidationError({"emoji": "Cannot react to a deleted message."})

    existing = MessageReaction.objects.filter(
        message=message,
        user=user,
        emoji=cleaned_emoji,
    ).first()
    if existing:
        existing.delete()
    else:
        MessageReaction.objects.create(message=message, user=user, emoji=cleaned_emoji)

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
