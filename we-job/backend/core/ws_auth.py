"""JWT authentication middleware for Django Channels WebSocket connections."""

from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import AccessToken

User = get_user_model()


@database_sync_to_async
def _get_user_from_token(raw_token):
    try:
        validated = AccessToken(raw_token)
        user_id = validated.get("user_id")
        if not user_id:
            return AnonymousUser()
        user = User.objects.filter(pk=user_id, is_active=True).first()
        return user or AnonymousUser()
    except (InvalidToken, TokenError, Exception):
        return AnonymousUser()


class JwtAuthMiddleware:
    """Authenticate WebSocket connections using `?token=<jwt>` query param."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode("utf-8")
        params = parse_qs(query_string)
        token_list = params.get("token") or []
        if token_list:
            scope["user"] = await _get_user_from_token(token_list[0])
        else:
            scope["user"] = AnonymousUser()
        return await self.inner(scope, receive, send)
