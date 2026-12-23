"""REST views for paginated message history and sending messages."""
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from apps.conversations.models import Conversation

from .models import Message
from .serializers import MessageSerializer
from .services import (
    broadcast_message_event,
    create_message,
    serialize_message_payload,
    verify_conversation_access,
)


class MessagePagination(PageNumberPagination):
    page_size = 30
    page_size_query_param = "page_size"
    max_page_size = 100


class ConversationMessageListCreateView(generics.ListCreateAPIView):
    """List paginated messages in a conversation or send a new message."""

    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = MessagePagination

    def _get_conversation(self):
        conversation = get_object_or_404(Conversation, pk=self.kwargs["conversation_id"])
        verify_conversation_access(self.request.user, conversation)
        return conversation

    def get_queryset(self):
        conversation = self._get_conversation()
        qs = (
            Message.objects.filter(conversation=conversation)
            .select_related("sender", "reply_to__sender")
            .prefetch_related("reactions", "receipts")
            .order_by("-created_at")
        )
        q = self.request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(is_deleted=False, content__icontains=q)
        return qs

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        # Return chronological order inside the page while paginating newest-first
        if isinstance(response.data, dict) and "results" in response.data:
            response.data["results"] = list(reversed(response.data["results"]))
        return response

    def create(self, request, *args, **kwargs):
        conversation = self._get_conversation()
        message = create_message(
            conversation=conversation,
            sender=request.user,
            content=request.data.get("content", ""),
            reply_to_id=request.data.get("reply_to"),
        )
        payload = serialize_message_payload(message, request=request)
        broadcast_message_event(conversation.id, "message.new", payload)
        return Response(payload, status=status.HTTP_201_CREATED)
