"""Business logic services for accounts and presence."""
from django.contrib.auth import get_user_model
from django.utils import timezone

User = get_user_model()


def set_user_presence(user: User, is_online: bool) -> User:
    """Update online presence and last_seen timestamp."""
    user.is_online = is_online
    user.last_seen = timezone.now()
    user.save(update_fields=["is_online", "last_seen", "updated_at"])
    return user
