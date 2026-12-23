"""REST API endpoints for reading and acknowledging notifications."""

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(APIView):
    """List the authenticated user's notifications and unread count."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        qs = Notification.objects.filter(recipient=request.user)
        unread_count = qs.filter(is_read=False).count()
        if request.query_params.get("unread_only") == "true":
            qs = qs.filter(is_read=False)
        notifications = qs[:40]
        return Response(
            {
                "unread_count": unread_count,
                "results": NotificationSerializer(notifications, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class NotificationMarkReadView(APIView):
    """Mark a single notification as read."""

    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk):
        notif = Notification.objects.filter(pk=pk, recipient=request.user).first()
        if not notif:
            return Response({"detail": "Notification not found."}, status=status.HTTP_404_NOT_FOUND)
        if not notif.is_read:
            notif.is_read = True
            notif.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notif).data, status=status.HTTP_200_OK)


class NotificationMarkAllReadView(APIView):
    """Mark all unread notifications as read for the authenticated user."""

    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        updated = Notification.objects.filter(recipient=request.user, is_read=False).update(
            is_read=True
        )
        return Response({"marked_read": updated, "unread_count": 0}, status=status.HTTP_200_OK)
