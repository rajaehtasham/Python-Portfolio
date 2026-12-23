"""REST views for listing and creating conversations."""
from django.db.models import Prefetch
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Conversation, ConversationParticipant
from .permissions import IsConversationParticipant
from .serializers import ConversationSerializer, DirectConversationCreateSerializer
from .services import get_or_create_direct_conversation


class ConversationListView(generics.ListAPIView):
    """List all conversations the authenticated user belongs to."""

    serializer_class = ConversationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        qs = (
            Conversation.objects.filter(participants__user=user)
            .prefetch_related(
                Prefetch(
                    "participants",
                    queryset=ConversationParticipant.objects.select_related("user"),
                )
            )
            .distinct()
            .order_by("-last_message_at", "-created_at")
        )
        archived = self.request.query_params.get("archived")
        if archived is not None:
            is_arch = archived.lower() in ("true", "1", "yes")
            qs = qs.filter(participants__user=user, participants__is_archived=is_arch)
        return qs


class DirectConversationCreateView(APIView):
    """Get or create a direct 1-to-1 conversation with another user."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = DirectConversationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        conversation, created = get_or_create_direct_conversation(
            request.user,
            serializer.validated_data["user_id"],
        )
        out = ConversationSerializer(conversation, context={"request": request}).data
        return Response(
            out,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ConversationDetailView(generics.RetrieveAPIView):
    """Retrieve a single conversation if the user is a participant."""

    serializer_class = ConversationSerializer
    permission_classes = [permissions.IsAuthenticated, IsConversationParticipant]
    lookup_field = "pk"

    def get_queryset(self):
        return Conversation.objects.prefetch_related(
            Prefetch(
                "participants",
                queryset=ConversationParticipant.objects.select_related("user"),
            )
        )
