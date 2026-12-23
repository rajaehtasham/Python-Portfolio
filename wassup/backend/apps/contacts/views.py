"""Views for listing, blocking, and unblocking users."""
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import UserBlock
from .serializers import UserBlockSerializer


class BlockListCreateView(generics.ListCreateAPIView):
    """List blocked users or block a user."""

    serializer_class = UserBlockSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UserBlock.objects.filter(blocker=self.request.user).select_related("blocked")


class UnblockUserView(APIView):
    """Unblock a previously blocked user by their user ID."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserBlockSerializer

    def delete(self, request, user_id):
        deleted, _ = UserBlock.objects.filter(
            blocker=request.user,
            blocked_id=user_id,
        ).delete()
        if not deleted:
            return Response({"detail": "Block relationship not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)
