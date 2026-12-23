"""Serializers for messages, replies, reactions, and receipts."""
from rest_framework import serializers

from apps.accounts.serializers import UserPublicSerializer

from .models import Message


class ReplyPreviewSerializer(serializers.ModelSerializer):
    """Compact preview of the message being replied to."""

    sender_name = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ("id", "sender_id", "sender_name", "content", "is_deleted")

    def get_sender_name(self, obj):
        return obj.sender.full_display_name

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.is_deleted:
            data["content"] = "Message deleted"
        return data


class MessageSerializer(serializers.ModelSerializer):
    """Full serialized message with sender, reply preview, reactions, and delivery status."""

    sender = UserPublicSerializer(read_only=True)
    sender_name = serializers.SerializerMethodField()
    reply_to_detail = ReplyPreviewSerializer(source="reply_to", read_only=True)
    attachment_url = serializers.SerializerMethodField()
    reactions = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = (
            "id",
            "conversation_id",
            "sender",
            "sender_id",
            "sender_name",
            "content",
            "reply_to",
            "reply_to_detail",
            "attachment_url",
            "attachment_name",
            "attachment_size",
            "attachment_type",
            "is_edited",
            "is_deleted",
            "reactions",
            "status",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "conversation_id",
            "sender",
            "sender_id",
            "is_edited",
            "is_deleted",
            "created_at",
            "updated_at",
        )

    def get_sender_name(self, obj):
        return obj.sender.full_display_name

    def get_attachment_url(self, obj):
        if not obj.attachment or obj.is_deleted:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.attachment.url) if request else obj.attachment.url

    def get_reactions(self, obj):
        request = self.context.get("request")
        current_user_id = request.user.id if request and request.user.is_authenticated else self.context.get("user_id")
        grouped = {}
        for r in obj.reactions.all():
            bucket = grouped.setdefault(r.emoji, {"emoji": r.emoji, "count": 0, "me": False})
            bucket["count"] += 1
            if current_user_id and r.user_id == current_user_id:
                bucket["me"] = True
        return list(grouped.values())

    def get_status(self, obj):
        receipts = list(obj.receipts.all())
        if not receipts:
            return "sent"
        if any(r.read_at is not None for r in receipts):
            return "read"
        if any(r.delivered_at is not None for r in receipts):
            return "delivered"
        return "sent"

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.is_deleted:
            data["content"] = "This message was deleted"
        return data
