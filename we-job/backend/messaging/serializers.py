"""Serializers for employer-candidate conversations and messages."""

from rest_framework import serializers

from .models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.IntegerField(source="sender.id", read_only=True)
    sender_name = serializers.CharField(source="sender.full_name", read_only=True)
    sender_role = serializers.CharField(source="sender.role", read_only=True)

    class Meta:
        model = Message
        fields = (
            "id",
            "conversation",
            "sender_id",
            "sender_name",
            "sender_role",
            "body",
            "is_read",
            "created_at",
        )
        read_only_fields = ("id", "conversation", "sender_id", "sender_name", "sender_role", "is_read", "created_at")


class ConversationListSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    job_title = serializers.SerializerMethodField()
    job_slug = serializers.SerializerMethodField()
    company_name = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = (
            "id",
            "other_user",
            "job",
            "job_title",
            "job_slug",
            "company_name",
            "application",
            "last_message",
            "unread_count",
            "updated_at",
        )

    def get_other_user(self, obj):
        request = self.context.get("request")
        current_user = request.user if request else None
        other = obj.candidate if current_user and obj.employer_id == current_user.id else obj.employer
        return {
            "id": other.id,
            "full_name": other.full_name,
            "email": other.email,
            "role": other.role,
        }

    def get_job_title(self, obj):
        return obj.job.title if obj.job else None

    def get_job_slug(self, obj):
        return obj.job.slug if obj.job else None

    def get_company_name(self, obj):
        return obj.job.company.name if obj.job and obj.job.company else None

    def get_last_message(self, obj):
        msg = obj.messages.order_by("-created_at").first()
        if not msg:
            return None
        return {
            "id": msg.id,
            "body": msg.body,
            "sender_id": msg.sender_id,
            "created_at": msg.created_at,
        }

    def get_unread_count(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return 0
        return obj.messages.filter(is_read=False).exclude(sender=request.user).count()


class ConversationDetailSerializer(ConversationListSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ConversationListSerializer.Meta):
        fields = ConversationListSerializer.Meta.fields + ("messages",)
