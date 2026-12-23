"""Serializers for user block management."""
from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.accounts.serializers import UserPublicSerializer

from .models import UserBlock

User = get_user_model()


class UserBlockSerializer(serializers.ModelSerializer):
    """Display blocked user details."""

    blocked_user = UserPublicSerializer(source="blocked", read_only=True)
    user_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = UserBlock
        fields = ("id", "user_id", "blocked_user", "created_at")
        read_only_fields = ("id", "blocked_user", "created_at")

    def validate_user_id(self, value):
        request = self.context["request"]
        if value == request.user.id:
            raise serializers.ValidationError("You cannot block yourself.")
        if not User.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError("User not found.")
        return value

    def create(self, validated_data):
        blocker = self.context["request"].user
        blocked_id = validated_data["user_id"]
        block, _ = UserBlock.objects.get_or_create(
            blocker=blocker,
            blocked_id=blocked_id,
        )
        return block
