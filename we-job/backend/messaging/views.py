"""REST API views for direct messaging between Employers and Job Seekers."""

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db.models import Q
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from applications.models import Application
from companies.models import Company, EmployerProfile
from notifications.models import Notification
from notifications.services import create_and_dispatch_notification
from .models import Conversation, Message
from .serializers import (
    ConversationDetailSerializer,
    ConversationListSerializer,
    MessageSerializer,
)


def _get_employer_company(user):
    profile = EmployerProfile.objects.filter(user=user).select_related("company").first()
    return (profile.company if profile else None) or Company.objects.filter(owner=user).first()


class ConversationListCreateView(APIView):
    """List user conversations or create/fetch a thread linked to an application."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        qs = (
            Conversation.objects.filter(Q(employer=request.user) | Q(candidate=request.user))
            .select_related("employer", "candidate", "job", "job__company")
            .prefetch_related("messages")
        )
        return Response(
            ConversationListSerializer(qs, many=True, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        application_id = request.data.get("application_id")
        if not application_id:
            return Response(
                {"application_id": "An application_id is required to start a conversation."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        application = (
            Application.objects.filter(pk=application_id)
            .select_related("job", "job__company", "job__posted_by", "applicant")
            .first()
        )
        if not application:
            return Response({"detail": "Application not found."}, status=status.HTTP_404_NOT_FOUND)

        if request.user.role == User.Role.EMPLOYER:
            company = _get_employer_company(request.user)
            if not company or application.job.company_id != company.id:
                return Response({"detail": "Not permitted for this application."}, status=status.HTTP_403_FORBIDDEN)
            employer_user = request.user
            candidate_user = application.applicant
        elif request.user.role == User.Role.JOB_SEEKER:
            if application.applicant_id != request.user.id:
                return Response({"detail": "Not permitted for this application."}, status=status.HTTP_403_FORBIDDEN)
            employer_user = application.job.posted_by or application.job.company.owner
            if not employer_user:
                return Response({"detail": "Employer contact unavailable."}, status=status.HTTP_400_BAD_REQUEST)
            candidate_user = request.user
        else:
            return Response({"detail": "Only employers and job seekers can message."}, status=status.HTTP_403_FORBIDDEN)

        conversation, _ = Conversation.objects.get_or_create(
            employer=employer_user,
            candidate=candidate_user,
            job=application.job,
            defaults={"application": application},
        )
        if conversation.application_id is None:
            conversation.application = application
            conversation.save(update_fields=["application"])

        return Response(
            ConversationDetailSerializer(conversation, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class ConversationDetailView(APIView):
    """Fetch conversation messages and mark unread messages from the other user as read."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, pk):
        conversation = (
            Conversation.objects.filter(pk=pk)
            .filter(Q(employer=request.user) | Q(candidate=request.user))
            .select_related("employer", "candidate", "job", "job__company")
            .prefetch_related("messages__sender")
            .first()
        )
        if not conversation:
            return Response({"detail": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)

        conversation.messages.filter(is_read=False).exclude(sender=request.user).update(is_read=True)
        return Response(
            ConversationDetailSerializer(conversation, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class ConversationSendMessageView(APIView):
    """Send a new message in a Conversation and broadcast via Channels + Notification."""

    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk):
        conversation = (
            Conversation.objects.filter(pk=pk)
            .filter(Q(employer=request.user) | Q(candidate=request.user))
            .select_related("employer", "candidate", "job")
            .first()
        )
        if not conversation:
            return Response({"detail": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)

        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"body": "Message body cannot be empty."}, status=status.HTTP_400_BAD_REQUEST)

        msg = Message.objects.create(conversation=conversation, sender=request.user, body=body)
        conversation.save(update_fields=["updated_at"])

        serialized = MessageSerializer(msg).data
        try:
            channel_layer = get_channel_layer()
            if channel_layer is not None:
                async_to_sync(channel_layer.group_send)(
                    f"conversation_{conversation.id}",
                    {"type": "chat_message", "message": serialized},
                )
        except Exception:
            pass

        recipient = (
            conversation.candidate
            if conversation.employer_id == request.user.id
            else conversation.employer
        )
        link = "/seeker/messages" if recipient.role == User.Role.JOB_SEEKER else "/employer/messages"
        job_suffix = f" ({conversation.job.title})" if conversation.job else ""
        create_and_dispatch_notification(
            recipient=recipient,
            notification_type=Notification.Type.NEW_MESSAGE,
            title=f"New message from {request.user.full_name}",
            message=f"{body[:120]}{job_suffix}",
            link=link,
        )

        return Response(serialized, status=status.HTTP_201_CREATED)
