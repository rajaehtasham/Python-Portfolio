"""Conversation and participant models for Wassup."""
import uuid

from django.conf import settings
from django.db import models


class Conversation(models.Model):
    """Represents a direct (1-to-1) or group conversation."""

    class ConversationType(models.TextChoices):
        DIRECT = "direct", "Direct"
        GROUP = "group", "Group"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    type = models.CharField(
        max_length=10,
        choices=ConversationType.choices,
        default=ConversationType.DIRECT,
        db_index=True,
    )
    name = models.CharField(max_length=120, blank=True)
    description = models.CharField(max_length=300, blank=True)
    avatar = models.ImageField(upload_to="group_avatars/%Y/%m/", blank=True, null=True)
    direct_key = models.CharField(max_length=80, unique=True, null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_conversations",
    )
    last_message_at = models.DateTimeField(null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-last_message_at", "-created_at"]
        indexes = [
            models.Index(fields=["type", "last_message_at"]),
        ]

    @staticmethod
    def build_direct_key(user_a_id, user_b_id) -> str:
        ids = sorted([str(user_a_id), str(user_b_id)])
        return f"{ids[0]}:{ids[1]}"

    def __str__(self) -> str:
        if self.type == self.ConversationType.GROUP and self.name:
            return f"Group: {self.name}"
        return f"Direct ({self.id})"


class ConversationParticipant(models.Model):
    """Membership and per-user preferences within a conversation."""

    class Role(models.TextChoices):
        OWNER = "owner", "Owner"
        ADMIN = "admin", "Admin"
        MEMBER = "member", "Member"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="participants",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversation_memberships",
    )
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.MEMBER)
    is_muted = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    is_pinned = models.BooleanField(default=False)
    last_read_at = models.DateTimeField(null=True, blank=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["conversation", "user"], name="unique_conversation_participant"),
        ]
        indexes = [
            models.Index(fields=["user", "is_archived", "is_pinned"]),
            models.Index(fields=["conversation", "user"]),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} in {self.conversation_id} ({self.role})"
