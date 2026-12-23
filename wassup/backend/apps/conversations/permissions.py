"""Permissions for conversation access."""
from rest_framework import permissions

from .models import ConversationParticipant


class IsConversationParticipant(permissions.BasePermission):
    """Allow access only to members of the target conversation."""

    def has_object_permission(self, request, view, obj):
        return ConversationParticipant.objects.filter(
            conversation=obj,
            user=request.user,
        ).exists()
