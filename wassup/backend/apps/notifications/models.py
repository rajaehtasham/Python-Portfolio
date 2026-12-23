"""Notification model for Wassup."""
import uuid

from django.conf import settings
from django.db import models

from apps.conversations.models import Conversation


class Notification(models.Model):
    """Persisted user notification with real-time delivery support."""

    class NotificationType(models.TextChoices):
        MESSAGE = "message", "New Message"
        GROUP_INVITE = "group_invite", "Group Invitation"
        MENTION = "mention", "Mention"
        SYSTEM = "system", "System"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="triggered_notifications",
    )
    type = models.CharField(
        max_length=20,
        choices=NotificationType.choices,
        default=NotificationType.MESSAGE,
        db_index=True,
    )
    title = models.CharField(max_length=160)
    body = models.CharField(max_length=320, blank=True)
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="notifications",
    )
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read", "-created_at"]),
        ]

    def __str__(self) -> str:
        return f"Notification({self.type}) -> {self.recipient_id}"
