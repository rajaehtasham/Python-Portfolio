"""WebSocket consumer for real-time messaging, typing, presence, and receipts."""
import json

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth.models import AnonymousUser
from django.core.serializers.json import DjangoJSONEncoder

from apps.accounts.services import set_user_presence
from apps.conversations.models import Conversation, ConversationParticipant

from .services import (
    create_message,
    mark_conversation_read,
    mark_pending_deliveries_for_user,
    serialize_message_payload,
)


class ChatConsumer(AsyncWebsocketConsumer):
    """Handles authenticated WebSocket connections for direct and group chats."""

    async def connect(self):
        user = self.scope.get("user")
        if not user or isinstance(user, AnonymousUser) or not user.is_authenticated:
            await self.close(code=4001)
            return

        self.user = user
        self.user_group = f"user_{self.user.id}"
        self.joined_conversations = set()

        await self.channel_layer.group_add(self.user_group, self.channel_name)

        conv_ids = await self._get_user_conversation_ids()
        for conv_id in conv_ids:
            group_name = f"conv_{conv_id}"
            await self.channel_layer.group_add(group_name, self.channel_name)
            self.joined_conversations.add(conv_id)

        updated_user = await self._set_presence(True)
        delivered_convs = await self._mark_pending_deliveries()
        await self.accept()

        await self.send_json_event(
            "connection.ready",
            {"user_id": str(self.user.id), "conversations": conv_ids},
        )

        # Broadcast online presence & pending delivery confirmations
        await self._broadcast_presence(True, updated_user.last_seen.isoformat())
        for cid in delivered_convs:
            await self.channel_layer.group_send(
                f"conv_{cid}",
                {
                    "type": "chat.event",
                    "event": "message.delivered",
                    "payload": {
                        "conversation_id": cid,
                        "user_id": str(self.user.id),
                    },
                },
            )

    async def disconnect(self, close_code):
        if not hasattr(self, "user") or not self.user.is_authenticated:
            return

        updated_user = await self._set_presence(False)
        await self._broadcast_presence(
            False,
            updated_user.last_seen.isoformat() if updated_user.last_seen else None,
        )

        await self.channel_layer.group_discard(self.user_group, self.channel_name)
        for conv_id in self.joined_conversations:
            await self.channel_layer.group_discard(f"conv_{conv_id}", self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        if not text_data:
            return
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            await self.send_json_event("error", {"detail": "Invalid JSON payload."})
            return

        action = data.get("type")
        if action == "message.send":
            await self._handle_message_send(data)
        elif action in ("typing.start", "typing.stop"):
            await self._handle_typing(data.get("conversation_id"), action == "typing.start")
        elif action == "message.read":
            await self._handle_mark_read(data.get("conversation_id"))
        elif action == "conversation.join":
            await self._handle_join_conversation(data.get("conversation_id"))
        elif action == "ping":
            await self.send_json_event("pong", {})
        else:
            await self.send_json_event("error", {"detail": f"Unknown event type: {action}"})

    async def _broadcast_presence(self, is_online: bool, last_seen: str | None):
        payload = {
            "user_id": str(self.user.id),
            "is_online": is_online,
            "last_seen": last_seen,
        }
        for conv_id in self.joined_conversations:
            await self.channel_layer.group_send(
                f"conv_{conv_id}",
                {
                    "type": "chat.event",
                    "event": "presence.update",
                    "payload": payload,
                },
            )

    async def _handle_join_conversation(self, conversation_id):
        if not conversation_id:
            return
        is_member = await self._is_member(conversation_id)
        if not is_member:
            await self.send_json_event("error", {"detail": "Unauthorized conversation."})
            return
        conv_str = str(conversation_id)
        if conv_str not in self.joined_conversations:
            await self.channel_layer.group_add(f"conv_{conv_str}", self.channel_name)
            self.joined_conversations.add(conv_str)

    async def _handle_typing(self, conversation_id, is_typing: bool):
        if not conversation_id:
            return
        if not await self._is_member(conversation_id):
            await self.send_json_event("error", {"detail": "Unauthorized conversation."})
            return
        await self.channel_layer.group_send(
            f"conv_{conversation_id}",
            {
                "type": "chat.event",
                "event": "typing.update",
                "payload": {
                    "conversation_id": str(conversation_id),
                    "user_id": str(self.user.id),
                    "username": self.user.username,
                    "display_name": self.user.full_display_name,
                    "is_typing": is_typing,
                },
            },
        )

    async def _handle_mark_read(self, conversation_id):
        if not conversation_id:
            return
        try:
            read_at = await self._mark_read_db(conversation_id)
        except Exception as exc:
            await self.send_json_event("error", {"detail": str(exc)})
            return

        await self.channel_layer.group_send(
            f"conv_{conversation_id}",
            {
                "type": "chat.event",
                "event": "message.read_receipt",
                "payload": {
                    "conversation_id": str(conversation_id),
                    "reader_id": str(self.user.id),
                    "read_at": read_at.isoformat(),
                },
            },
        )

    async def _handle_message_send(self, data):
        conversation_id = data.get("conversation_id")
        content = data.get("content", "")
        reply_to = data.get("reply_to")

        if not conversation_id:
            await self.send_json_event("error", {"detail": "conversation_id is required."})
            return

        try:
            payload, participant_user_ids = await self._persist_message(
                conversation_id=conversation_id,
                content=content,
                reply_to_id=reply_to,
            )
        except Exception as exc:
            await self.send_json_event("error", {"detail": str(exc)})
            return

        conv_group = f"conv_{conversation_id}"
        if str(conversation_id) not in self.joined_conversations:
            await self.channel_layer.group_add(conv_group, self.channel_name)
            self.joined_conversations.add(str(conversation_id))

        await self.channel_layer.group_send(
            conv_group,
            {
                "type": "chat.event",
                "event": "message.new",
                "payload": payload,
            },
        )
        for uid in participant_user_ids:
            if str(uid) != str(self.user.id):
                await self.channel_layer.group_send(
                    f"user_{uid}",
                    {
                        "type": "chat.event",
                        "event": "conversation.updated",
                        "payload": {
                            "conversation_id": str(conversation_id),
                            "message": payload,
                        },
                    },
                )

    async def chat_event(self, event):
        await self.send_json_event(event["event"], event["payload"])

    async def send_json_event(self, event_type: str, payload: dict):
        await self.send(
            text_data=json.dumps({"type": event_type, "payload": payload}, cls=DjangoJSONEncoder)
        )

    @database_sync_to_async
    def _get_user_conversation_ids(self):
        return [
            str(cid)
            for cid in ConversationParticipant.objects.filter(user=self.user).values_list(
                "conversation_id", flat=True
            )
        ]

    @database_sync_to_async
    def _is_member(self, conversation_id):
        return ConversationParticipant.objects.filter(
            conversation_id=conversation_id, user=self.user
        ).exists()

    @database_sync_to_async
    def _set_presence(self, online: bool):
        return set_user_presence(self.user, online)

    @database_sync_to_async
    def _mark_pending_deliveries(self):
        return mark_pending_deliveries_for_user(self.user)

    @database_sync_to_async
    def _mark_read_db(self, conversation_id):
        conversation = Conversation.objects.get(pk=conversation_id)
        return mark_conversation_read(conversation, self.user)

    @database_sync_to_async
    def _persist_message(self, conversation_id, content, reply_to_id=None):
        conversation = Conversation.objects.get(pk=conversation_id)
        message = create_message(
            conversation=conversation,
            sender=self.user,
            content=content,
            reply_to_id=reply_to_id,
        )
        payload = serialize_message_payload(message)
        participant_ids = list(
            ConversationParticipant.objects.filter(conversation=conversation).values_list(
                "user_id", flat=True
            )
        )
        return payload, participant_ids
