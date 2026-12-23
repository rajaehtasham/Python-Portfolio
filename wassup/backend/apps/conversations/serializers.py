"""Serializers for direct & group conversations and participants."""
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

from apps.accounts.serializers import ALLOWED_AVATAR_FORMATS, UserPublicSerializer

from .models import Conversation, ConversationParticipant


class ParticipantSerializer(serializers.ModelSerializer):
    """Public participant details inside a conversation."""

    user = UserPublicSerializer(read_only=True)

    class Meta:
        model = ConversationParticipant
        fields = ("id", "user", "role", "joined_at")


class ConversationSerializer(serializers.ModelSerializer):
    """Serialized conversation tailored to the requesting user."""

    participants = ParticipantSerializer(many=True, read_only=True)
    display_name = serializers.SerializerMethodField()
    other_user = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    is_muted = serializers.SerializerMethodField()
    is_archived = serializers.SerializerMethodField()
    is_pinned = serializers.SerializerMethodField()
    my_role = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = (
            "id",
            "type",
            "name",
            "description",
            "display_name",
            "avatar_url",
            "other_user",
            "participants",
            "my_role",
            "last_message",
            "unread_count",
            "is_muted",
            "is_archived",
            "is_pinned",
            "last_message_at",
            "created_at",
        )

    def _my_membership(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        for p in obj.participants.all():
            if p.user_id == request.user.id:
                return p
        return None

    def _other_participant(self, obj):
        request = self.context.get("request")
        if obj.type != Conversation.ConversationType.DIRECT or not request:
            return None
        for p in obj.participants.all():
            if p.user_id != request.user.id:
                return p
        return None

    def get_display_name(self, obj):
        if obj.type == Conversation.ConversationType.GROUP:
            return obj.name or "Untitled Group"
        other = self._other_participant(obj)
        return other.user.full_display_name if other else "Direct Chat"

    def get_other_user(self, obj):
        other = self._other_participant(obj)
        if not other:
            return None
        return UserPublicSerializer(other.user, context=self.context).data

    def get_avatar_url(self, obj):
        if obj.type == Conversation.ConversationType.GROUP:
            if not obj.avatar:
                return None
            request = self.context.get("request")
            return request.build_absolute_uri(obj.avatar.url) if request else obj.avatar.url
        other = self._other_participant(obj)
        if other and other.user.avatar:
            request = self.context.get("request")
            return request.build_absolute_uri(other.user.avatar.url) if request else other.user.avatar.url
        return None

    def get_last_message(self, obj):
        prefetched = getattr(obj, "prefetched_messages", None)
        if prefetched is not None:
            last_msg = prefetched[0] if prefetched else None
        else:
            last_msg = obj.messages.order_by("-created_at").select_related("sender").first()
        if not last_msg:
            return None
        return {
            "id": str(last_msg.id),
            "sender_id": str(last_msg.sender_id),
            "sender_name": last_msg.sender.full_display_name,
            "content": "Message deleted" if last_msg.is_deleted else last_msg.content,
            "attachment_type": last_msg.attachment_type,
            "is_deleted": last_msg.is_deleted,
            "created_at": last_msg.created_at.isoformat(),
        }

    def get_unread_count(self, obj):
        request = self.context.get("request")
        membership = self._my_membership(obj)
        if not membership or not request:
            return 0
        prefetched = getattr(obj, "prefetched_messages", None)
        if prefetched is not None:
            last_read = membership.last_read_at
            return sum(
                1
                for m in prefetched
                if not m.is_deleted
                and m.sender_id != request.user.id
                and (last_read is None or m.created_at > last_read)
            )
        qs = obj.messages.filter(is_deleted=False).exclude(sender_id=request.user.id)
        if membership.last_read_at:
            qs = qs.filter(created_at__gt=membership.last_read_at)
        return qs.count()

    def get_is_muted(self, obj):
        m = self._my_membership(obj)
        return m.is_muted if m else False

    def get_is_archived(self, obj):
        m = self._my_membership(obj)
        return m.is_archived if m else False

    def get_is_pinned(self, obj):
        m = self._my_membership(obj)
        return m.is_pinned if m else False

    def get_my_role(self, obj):
        m = self._my_membership(obj)
        return m.role if m else None


class DirectConversationCreateSerializer(serializers.Serializer):
    """Input serializer for starting or opening a 1-to-1 chat."""

    user_id = serializers.UUIDField()


class GroupConversationCreateSerializer(serializers.Serializer):
    """Input serializer for creating a group conversation."""

    name = serializers.CharField(max_length=120)
    description = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")
    member_ids = serializers.ListField(
        child=serializers.UUIDField(),
        min_length=1,
    )
    avatar = serializers.ImageField(required=False, allow_null=True)

    def validate_avatar(self, value):
        if value is None:
            return value
        try:
            img = Image.open(value)
            img.verify()
            if img.format not in ALLOWED_AVATAR_FORMATS:
                raise serializers.ValidationError("Group avatar must be JPEG, PNG, WEBP, or GIF.")
            value.seek(0)
        except (UnidentifiedImageError, OSError):
            raise serializers.ValidationError("Uploaded file is not a valid image.")
        return value


class GroupConversationUpdateSerializer(serializers.ModelSerializer):
    """Allow owner/admin to update group name, description, and avatar."""

    class Meta:
        model = Conversation
        fields = ("name", "description", "avatar")

    def validate_avatar(self, value):
        if value is None:
            return value
        try:
            img = Image.open(value)
            img.verify()
            if img.format not in ALLOWED_AVATAR_FORMATS:
                raise serializers.ValidationError("Group avatar must be JPEG, PNG, WEBP, or GIF.")
            value.seek(0)
        except (UnidentifiedImageError, OSError):
            raise serializers.ValidationError("Uploaded file is not a valid image.")
        return value


class GroupAddMembersSerializer(serializers.Serializer):
    member_ids = serializers.ListField(child=serializers.UUIDField(), min_length=1)


class GroupMemberRoleSerializer(serializers.Serializer):
    role = serializers.ChoiceField(
        choices=[ConversationParticipant.Role.ADMIN, ConversationParticipant.Role.MEMBER]
    )


class ConversationPreferencesSerializer(serializers.ModelSerializer):
    """Update per-user mute, archive, and pin flags for a conversation."""

    class Meta:
        model = ConversationParticipant
        fields = ("is_muted", "is_archived", "is_pinned")
