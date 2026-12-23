"""WebSocket consumer for real-time messaging inside a Conversation."""

import json
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer

from .models import Conversation


@database_sync_to_async
def _is_participant(conversation_id, user_id):
    return Conversation.objects.filter(pk=conversation_id).filter(
        employer_id=user_id
    ).exists() or Conversation.objects.filter(pk=conversation_id, candidate_id=user_id).exists()


class ConversationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return

        conversation_id = self.scope["url_route"]["kwargs"]["conversation_id"]
        allowed = await _is_participant(conversation_id, user.id)
        if not allowed:
            await self.close(code=4003)
            return

        self.group_name = f"conversation_{conversation_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def chat_message(self, event):
        await self.send(
            text_data=json.dumps(
                {
                    "event": "message",
                    "message": event["message"],
                }
            )
        )
