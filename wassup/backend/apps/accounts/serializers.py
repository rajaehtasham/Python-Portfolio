"""Serializers for user registration, authentication, and profiles."""
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

User = get_user_model()

ALLOWED_AVATAR_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


class UserPublicSerializer(serializers.ModelSerializer):
    """Safe public representation of a Wassup user."""

    full_display_name = serializers.ReadOnlyField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "display_name",
            "full_display_name",
            "bio",
            "avatar_url",
            "is_online",
            "last_seen",
        )
        read_only_fields = fields

    def get_avatar_url(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get("request")
        url = obj.avatar.url
        return request.build_absolute_uri(url) if request else url


class UserMeSerializer(UserPublicSerializer):
    """Authenticated user's own full profile."""

    class Meta(UserPublicSerializer.Meta):
        fields = UserPublicSerializer.Meta.fields + (
            "email",
            "theme_preference",
            "date_joined",
        )
        read_only_fields = ("id", "email", "is_online", "last_seen", "date_joined", "avatar_url", "full_display_name")


class RegisterSerializer(serializers.ModelSerializer):
    """Validate and create a new Wassup user."""

    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})
    confirm_password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ("email", "username", "display_name", "password", "confirm_password")

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_username(self, value):
        cleaned = value.strip()
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError("This username is already taken.")
        return cleaned

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        temp_user = User(
            email=attrs.get("email", ""),
            username=attrs.get("username", ""),
            display_name=attrs.get("display_name", ""),
        )
        try:
            validate_password(attrs["password"], user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})

        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        return user


class LoginSerializer(serializers.Serializer):
    """Authenticate a user via email or username."""

    identifier = serializers.CharField(help_text="Email address or username")
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        identifier = attrs.get("identifier", "").strip()
        password = attrs.get("password", "")

        user_obj = (
            User.objects.filter(email__iexact=identifier).first()
            or User.objects.filter(username__iexact=identifier).first()
        )
        if not user_obj:
            raise serializers.ValidationError("Invalid credentials.")

        user = authenticate(
            request=self.context.get("request"),
            username=user_obj.email,
            password=password,
        )
        if not user:
            raise serializers.ValidationError("Invalid credentials.")
        if not user.is_active:
            raise serializers.ValidationError("This account is disabled.")

        attrs["user"] = user
        return attrs


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Allow updating profile details and validated avatar uploads."""

    class Meta:
        model = User
        fields = ("username", "display_name", "bio", "avatar", "theme_preference")

    def validate_username(self, value):
        cleaned = value.strip()
        qs = User.objects.filter(username__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This username is already taken.")
        return cleaned

    def validate_avatar(self, value):
        if value is None:
            return value
        max_bytes = min(settings.MAX_UPLOAD_SIZE_MB, 5) * 1024 * 1024
        if value.size > max_bytes:
            raise serializers.ValidationError("Avatar image must be 5 MB or smaller.")
        try:
            img = Image.open(value)
            img.verify()
            if img.format not in ALLOWED_AVATAR_FORMATS:
                raise serializers.ValidationError("Avatar must be a JPEG, PNG, WEBP, or GIF image.")
            value.seek(0)
        except (UnidentifiedImageError, OSError):
            raise serializers.ValidationError("Uploaded file is not a valid image.")
        return value


class ChangePasswordSerializer(serializers.Serializer):
    """Validate and update an authenticated user's password."""

    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError({"current_password": "Current password is incorrect."})
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "New passwords do not match."})
        try:
            validate_password(attrs["new_password"], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"new_password": list(exc.messages)})
        return attrs
