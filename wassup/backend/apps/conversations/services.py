"""Business services for creating and querying conversations."""
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.contacts.services import is_blocked_between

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
