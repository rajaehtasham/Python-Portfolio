"""Business services for creating and managing direct and group conversations."""
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.contacts.services import is_blocked_between
from apps.notifications.models import Notification
from apps.notifications.services import create_and_dispatch_notification

from .models import Conversation, ConversationParticipant

User = get_user_model()


@transaction.atomic
def get_or_create_direct_conversation(user, target_user_id) -> tuple[Conversation, bool]:
    """Return an existing direct conversation between two users or create one."""
    if str(user.id) == str(target_user_id):
        raise ValidationError({"user_id": "Cannot start a direct conversation with yourself."})

    target_user = User.objects.filter(pk=target_user_id, is_active=True).first()
    if not target_user:
        raise ValidationError({"user_id": "Target user not found."})

    if is_blocked_between(user, target_user):
        raise PermissionDenied("You cannot message this user due to block settings.")

    direct_key = Conversation.build_direct_key(user.id, target_user.id)
    conversation = Conversation.objects.filter(direct_key=direct_key).first()
    if conversation:
        return conversation, False

    conversation = Conversation.objects.create(
        type=Conversation.ConversationType.DIRECT,
        direct_key=direct_key,
        created_by=user,
        last_message_at=timezone.now(),
    )
    ConversationParticipant.objects.bulk_create(
        [
            ConversationParticipant(
                conversation=conversation,
                user=user,
                role=ConversationParticipant.Role.MEMBER,
                last_read_at=timezone.now(),
            ),
            ConversationParticipant(
                conversation=conversation,
                user=target_user,
                role=ConversationParticipant.Role.MEMBER,
            ),
        ]
    )
    return conversation, True


@transaction.atomic
def create_group_conversation(
    *,
    creator,
    name: str,
    member_ids: list,
    description: str = "",
    avatar=None,
) -> Conversation:
    """Create a group conversation with creator as owner and validated members."""
    cleaned_name = (name or "").strip()
    if not cleaned_name:
        raise ValidationError({"name": "Group name is required."})

    unique_ids = {str(uid) for uid in member_ids if str(uid) != str(creator.id)}
    users = list(User.objects.filter(pk__in=unique_ids, is_active=True))
    if not users:
        raise ValidationError({"member_ids": "Select at least one valid member."})

    for member in users:
        if is_blocked_between(creator, member):
            raise PermissionDenied(f"Cannot add {member.username} due to block settings.")

    now = timezone.now()
    conversation = Conversation.objects.create(
        type=Conversation.ConversationType.GROUP,
        name=cleaned_name,
        description=(description or "").strip(),
        avatar=avatar,
        created_by=creator,
        last_message_at=now,
    )

    participants = [
        ConversationParticipant(
            conversation=conversation,
            user=creator,
            role=ConversationParticipant.Role.OWNER,
            last_read_at=now,
        )
    ] + [
        ConversationParticipant(
            conversation=conversation,
            user=member,
            role=ConversationParticipant.Role.MEMBER,
        )
        for member in users
    ]
    ConversationParticipant.objects.bulk_create(participants)
    for member in users:
        create_and_dispatch_notification(
            recipient=member,
            actor=creator,
            notif_type=Notification.NotificationType.GROUP_INVITE,
            title=f"Added to group {conversation.name}",
            body=f"{creator.full_display_name} added you to {conversation.name}.",
            conversation=conversation,
        )
    return conversation


def require_group_admin(conversation: Conversation, user) -> ConversationParticipant:
    """Ensure conversation is a group and the acting user is owner or admin."""
    if conversation.type != Conversation.ConversationType.GROUP:
        raise ValidationError("Member management is only available for group conversations.")
    membership = ConversationParticipant.objects.filter(
        conversation=conversation,
        user=user,
    ).first()
    if not membership or membership.role not in (
        ConversationParticipant.Role.OWNER,
        ConversationParticipant.Role.ADMIN,
    ):
        raise PermissionDenied("Only group owners or admins can perform this action.")
    return membership


@transaction.atomic
def add_group_members(conversation: Conversation, actor, user_ids: list) -> list[ConversationParticipant]:
    """Add new members to a group conversation."""
    require_group_admin(conversation, actor)
    existing_ids = set(
        str(uid)
        for uid in ConversationParticipant.objects.filter(conversation=conversation).values_list(
            "user_id", flat=True
        )
    )
    candidate_ids = [str(uid) for uid in user_ids if str(uid) not in existing_ids]
    users = list(User.objects.filter(pk__in=candidate_ids, is_active=True))
    if not users:
        return []

    created = [
        ConversationParticipant(
            conversation=conversation,
            user=u,
            role=ConversationParticipant.Role.MEMBER,
        )
        for u in users
    ]
    result = ConversationParticipant.objects.bulk_create(created)
    for u in users:
        create_and_dispatch_notification(
            recipient=u,
            actor=actor,
            notif_type=Notification.NotificationType.GROUP_INVITE,
            title=f"Added to group {conversation.name}",
            body=f"{actor.full_display_name} added you to {conversation.name}.",
            conversation=conversation,
        )
    return result


def remove_group_member(conversation: Conversation, actor, target_user_id) -> None:
    """Remove a member (by admin/owner) or allow a member to leave."""
    if conversation.type != Conversation.ConversationType.GROUP:
        raise ValidationError("Member removal is only available for group conversations.")

    actor_membership = ConversationParticipant.objects.filter(
        conversation=conversation, user=actor
    ).first()
    if not actor_membership:
        raise PermissionDenied("You are not a member of this group.")

    target_membership = ConversationParticipant.objects.filter(
        conversation=conversation, user_id=target_user_id
    ).first()
    if not target_membership:
        raise ValidationError({"user_id": "User is not a member of this group."})

    is_self = str(actor.id) == str(target_user_id)
    if not is_self:
        if actor_membership.role not in (
            ConversationParticipant.Role.OWNER,
            ConversationParticipant.Role.ADMIN,
        ):
            raise PermissionDenied("Only owners or admins can remove other members.")
        if target_membership.role == ConversationParticipant.Role.OWNER:
            raise PermissionDenied("Cannot remove the group owner.")

    target_membership.delete()
