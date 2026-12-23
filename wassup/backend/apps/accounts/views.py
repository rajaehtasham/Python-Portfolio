"""API views for Wassup authentication, profiles, and user search."""
from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.contacts.models import UserBlock

from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserMeSerializer,
    UserPublicSerializer,
)
from .services import set_user_presence

User = get_user_model()


def _tokens_for_user(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class RegisterView(APIView):
    """Register a new user and issue JWT tokens."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = RegisterSerializer

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        set_user_presence(user, True)
        return Response(
            {
                "user": UserMeSerializer(user, context={"request": request}).data,
                "tokens": _tokens_for_user(user),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """Authenticate an existing user and issue JWT tokens."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"
    serializer_class = LoginSerializer

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        set_user_presence(user, True)
        return Response(
            {
                "user": UserMeSerializer(user, context={"request": request}).data,
                "tokens": _tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    """Blacklist refresh token and mark user offline."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = None

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except TokenError:
                return Response(
                    {"detail": "Invalid or expired refresh token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        set_user_presence(request.user, False)
        return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)


class MeView(APIView):
    """Retrieve or update the authenticated user's profile."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    serializer_class = UserMeSerializer

    def get(self, request):
        return Response(UserMeSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserMeSerializer(request.user, context={"request": request}).data)


class ChangePasswordView(APIView):
    """Allow an authenticated user to change their password."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ChangePasswordSerializer

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."}, status=status.HTTP_200_OK)


class UserSearchListView(generics.ListAPIView):
    """Search active Wassup users while respecting block relationships."""

    serializer_class = UserPublicSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        blocked_by_me = UserBlock.objects.filter(blocker=user).values_list("blocked_id", flat=True)
        blocked_me = UserBlock.objects.filter(blocked=user).values_list("blocker_id", flat=True)

        qs = (
            User.objects.filter(is_active=True)
            .exclude(pk=user.pk)
            .exclude(pk__in=blocked_by_me)
            .exclude(pk__in=blocked_me)
        )
        q = self.request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(
                Q(username__icontains=q)
                | Q(display_name__icontains=q)
                | Q(email__icontains=q)
            )
        return qs.order_by("-is_online", "username")


class UserDetailView(generics.RetrieveAPIView):
    """Retrieve public profile and presence for a specific user."""

    serializer_class = UserPublicSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "pk"

    def get_queryset(self):
        user = self.request.user
        blocked_me = UserBlock.objects.filter(blocked=user).values_list("blocker_id", flat=True)
        return User.objects.filter(is_active=True).exclude(pk__in=blocked_me)
