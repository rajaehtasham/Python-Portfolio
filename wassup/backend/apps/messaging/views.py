"""REST views for messages, attachments, edits, deletes, reactions, and shared media."""
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.conversations.models import Conversation

from .models import Message
from .serializers import MessageSerializer
from .services import (
    broadcast_message_event,
    create_message,
    edit_message,
    serialize_message_payload,
    soft_delete_message,
    toggle_message_reaction,
    verify_conversation_access,
)


class MessageHistoryPagination(PageNumberPagination):
    page_size = 30
    page_size_query_param = "page_size"
    max_page_size = 100


class ConversationMessageListCreateView(generics.ListCreateAPIView):
    """List paginated messages in a conversation or send a new message/attachment."""

    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = MessageHistoryPagination
    parser_classes = [JSONParser, MultiPartParser, FormParser]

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
            attachment=request.FILES.get("attachment"),
        )
        payload = serialize_message_payload(message, request=request)
        broadcast_message_event(conversation.id, "message.new", payload)
        return Response(payload, status=status.HTTP_201_CREATED)


class MessageDetailView(APIView):
    """Edit or soft-delete an owned message."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = MessageSerializer

    def patch(self, request, message_id):
        message = get_object_or_404(Message, pk=message_id)
        updated = edit_message(message, request.user, request.data.get("content", ""))
        payload = serialize_message_payload(updated, request=request)
        broadcast_message_event(message.conversation_id, "message.updated", payload)
        return Response(payload)

    def delete(self, request, message_id):
        message = get_object_or_404(Message, pk=message_id)
        deleted = soft_delete_message(message, request.user)
        payload = serialize_message_payload(deleted, request=request)
        broadcast_message_event(message.conversation_id, "message.deleted", payload)
        return Response(payload)


class MessageReactionToggleView(APIView):
    """Toggle an emoji reaction on a message."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = MessageSerializer

    def post(self, request, message_id):
        message = get_object_or_404(Message, pk=message_id)
        updated = toggle_message_reaction(message, request.user, request.data.get("emoji", ""))
        payload = serialize_message_payload(updated, request=request)
        broadcast_message_event(message.conversation_id, "message.reaction", payload)
        return Response(payload)


class MessageAttachmentDownloadView(APIView):
    """Securely serve a message attachment only to authorized conversation members."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = None

    def get(self, request, message_id):
        message = get_object_or_404(Message, pk=message_id)
        verify_conversation_access(request.user, message.conversation)
        if message.is_deleted or not message.attachment:
            return Response({"detail": "Attachment not found."}, status=status.HTTP_404_NOT_FOUND)
        return FileResponse(
            message.attachment.open("rb"),
            as_attachment=(message.attachment_type == "document"),
            filename=message.attachment_name or "attachment",
        )


class ConversationSharedMediaView(APIView):
    """Return shared images and documents inside a conversation."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = MessageSerializer

    def get(self, request, conversation_id):
        conversation = get_object_or_404(Conversation, pk=conversation_id)
        verify_conversation_access(request.user, conversation)
        messages = (
            Message.objects.filter(
                conversation=conversation,
                is_deleted=False,
            )
            .exclude(attachment_type="")
            .select_related("sender", "reply_to__sender")
            .prefetch_related("reactions", "receipts")
            .order_by("-created_at")
        )
        serialized = MessageSerializer(messages, many=True, context={"request": request}).data
        images = [m for m in serialized if m["attachment_type"] == "image"]
        documents = [m for m in serialized if m["attachment_type"] == "document"]
        return Response({"images": images, "documents": documents})
