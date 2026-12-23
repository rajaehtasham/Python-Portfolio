"""Helper services for user blocking checks."""
from django.db.models import Q

from .models import UserBlock


def is_blocked_between(user_a, user_b) -> bool:
    """Return True if either user has blocked the other."""
    return UserBlock.objects.filter(
        Q(blocker=user_a, blocked=user_b) | Q(blocker=user_b, blocked=user_a)
    ).exists()
