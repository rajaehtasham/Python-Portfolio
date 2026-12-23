"""REST views for conversations, groups, membership, and read state."""
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.messaging.models import Message
from apps.messaging.services import broadcast_message_event, mark_conversation_read

from .models import Conversation, ConversationParticipant
from .permissions import IsConversationParticipant
from .serializers import (
    ConversationPreferencesSerializer,
    ConversationSerializer,
    DirectConversationCreateSerializer,
    GroupAddMembersSerializer,
    GroupConversationCreateSerializer,
    GroupConversationUpdateSerializer,
    GroupMemberRoleSerializer,
)
from .services import (
    add_group_members,
    create_group_conversation,
    get_or_create_direct_conversation,
    remove_group_member,
    require_group_admin,
)


def _conversation_queryset():
    return Conversation.objects.prefetch_related(
        Prefetch(
            "participants",
            queryset=ConversationParticipant.objects.select_related("user"),
        ),
        Prefetch(
            "messages",
            queryset=Message.objects.select_related("sender").order_by("-created_at"),
            to_attr="prefetched_messages",
        ),
    )


class ConversationListView(generics.ListAPIView):
    """List all conversations the authenticated user belongs to."""

    serializer_class = ConversationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        qs = (
            _conversation_queryset()
            .filter(participants__user=user)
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
    serializer_class = DirectConversationCreateSerializer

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


class GroupConversationCreateView(APIView):
    """Create a new group conversation."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    serializer_class = GroupConversationCreateSerializer

    def post(self, request):
        serializer = GroupConversationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        conversation = create_group_conversation(
            creator=request.user,
            name=serializer.validated_data["name"],
            description=serializer.validated_data.get("description", ""),
            member_ids=serializer.validated_data["member_ids"],
            avatar=serializer.validated_data.get("avatar"),
        )
        conversation = _conversation_queryset().get(pk=conversation.pk)
        return Response(
            ConversationSerializer(conversation, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class ConversationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update (group admins/owners), or delete a conversation."""

    permission_classes = [permissions.IsAuthenticated, IsConversationParticipant]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    lookup_field = "pk"

    def get_queryset(self):
        return _conversation_queryset()

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return GroupConversationUpdateSerializer
        return ConversationSerializer

    def update(self, request, *args, **kwargs):
        conversation = self.get_object()
        require_group_admin(conversation, request.user)
        serializer = GroupConversationUpdateSerializer(
            conversation,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = _conversation_queryset().get(pk=conversation.pk)
        return Response(ConversationSerializer(refreshed, context={"request": request}).data)

    def perform_destroy(self, instance):
        if instance.type == Conversation.ConversationType.GROUP:
            is_owner = ConversationParticipant.objects.filter(
                conversation=instance,
                user=self.request.user,
                role=ConversationParticipant.Role.OWNER,
            ).exists()
            if not is_owner:
                raise PermissionDenied("Only the group owner can delete this group.")
        instance.delete()


class GroupMemberAddView(APIView):
    """Add new members to a group conversation."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = GroupAddMembersSerializer

    def post(self, request, pk):
        conversation = get_object_or_404(_conversation_queryset(), pk=pk)
        serializer = GroupAddMembersSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        add_group_members(conversation, request.user, serializer.validated_data["member_ids"])
        refreshed = _conversation_queryset().get(pk=conversation.pk)
        return Response(ConversationSerializer(refreshed, context={"request": request}).data)


class GroupMemberManageView(APIView):
    """Update a group member's role (owner only) or remove a member."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = GroupMemberRoleSerializer

    def patch(self, request, pk, user_id):
        conversation = get_object_or_404(Conversation, pk=pk)
        if conversation.type != Conversation.ConversationType.GROUP:
            raise ValidationError("Roles only apply to group conversations.")
        owner_check = ConversationParticipant.objects.filter(
            conversation=conversation,
            user=request.user,
            role=ConversationParticipant.Role.OWNER,
        ).exists()
        if not owner_check:
            raise PermissionDenied("Only the group owner can change member roles.")

        target = get_object_or_404(
            ConversationParticipant, conversation=conversation, user_id=user_id
        )
        if target.role == ConversationParticipant.Role.OWNER:
            raise ValidationError("Cannot change the owner's role.")

        serializer = GroupMemberRoleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        target.role = serializer.validated_data["role"]
        target.save(update_fields=["role"])
        refreshed = _conversation_queryset().get(pk=conversation.pk)
        return Response(ConversationSerializer(refreshed, context={"request": request}).data)

    def delete(self, request, pk, user_id):
        conversation = get_object_or_404(Conversation, pk=pk)
        remove_group_member(conversation, request.user, user_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ConversationMarkReadView(APIView):
    """Mark all messages in a conversation as read for the requesting user."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ConversationSerializer

    def post(self, request, pk):
        conversation = get_object_or_404(Conversation, pk=pk)
        read_at = mark_conversation_read(conversation, request.user)
        broadcast_message_event(
            conversation.id,
            "message.read_receipt",
            {
                "conversation_id": str(conversation.id),
                "reader_id": str(request.user.id),
                "read_at": read_at.isoformat(),
            },
        )
        return Response({"conversation_id": str(conversation.id), "read_at": read_at.isoformat()})


class ConversationPreferencesView(APIView):
    """Update mute, archive, and pin preferences for the requesting participant."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ConversationPreferencesSerializer

    def patch(self, request, pk):
        membership = get_object_or_404(
            ConversationParticipant, conversation_id=pk, user=request.user
        )
        serializer = ConversationPreferencesSerializer(
            membership, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        refreshed = _conversation_queryset().get(pk=pk)
        return Response(ConversationSerializer(refreshed, context={"request": request}).data)
