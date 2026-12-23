"""Serializers for user notifications."""
from rest_framework import serializers

from apps.accounts.serializers import UserPublicSerializer

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Serialized notification item."""

    actor = UserPublicSerializer(read_only=True)
    conversation_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Notification
        fields = (
            "id",
            "type",
            "title",
            "body",
            "actor",
            "conversation_id",
            "is_read",
            "created_at",
        )
        read_only_fields = fields
