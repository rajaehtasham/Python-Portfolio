"""Permissions for conversation access and group role enforcement."""
from rest_framework import permissions

from .models import ConversationParticipant


class IsConversationParticipant(permissions.BasePermission):
    """Allow access only to members of the target conversation."""

    def has_object_permission(self, request, view, obj):
        return ConversationParticipant.objects.filter(
            conversation=obj,
            user=request.user,
        ).exists()


class IsGroupAdminOrOwner(permissions.BasePermission):
    """Allow mutating group metadata/members only for owners or admins."""

    def has_object_permission(self, request, view, obj):
        return ConversationParticipant.objects.filter(
            conversation=obj,
            user=request.user,
            role__in=[
                ConversationParticipant.Role.OWNER,
                ConversationParticipant.Role.ADMIN,
            ],
        ).exists()
