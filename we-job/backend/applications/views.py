"""Views for Job Seeker applications and Employer applicant review."""

from django.db import transaction
from django.db.models import Q
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from companies.models import Company, EmployerProfile
from core.permissions import IsEmployer, IsJobSeeker
from .models import Application, ApplicationStatusHistory, Interview, JobReport
from .serializers import (
    ApplicationCreateSerializer,
    EmployerApplicationSerializer,
    EmployerApplicationUpdateSerializer,
    InterviewSerializer,
    InterviewWriteSerializer,
    JobReportCreateSerializer,
    SeekerApplicationSerializer,
)


def _get_employer_company(user):
    profile = EmployerProfile.objects.filter(user=user).select_related("company").first()
    return (profile.company if profile else None) or Company.objects.filter(owner=user).first()


class SeekerApplicationListCreateView(generics.ListCreateAPIView):
    """List the authenticated Job Seeker's applications or submit a new one."""

    permission_classes = (IsJobSeeker,)
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filterset_fields = ("status",)
    ordering = ("-created_at",)

    def get_queryset(self):
        return (
            Application.objects.filter(applicant=self.request.user)
            .select_related("job", "job__company", "job__category", "applicant__seeker_profile")
            .prefetch_related("job__required_skills", "status_history__changed_by")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ApplicationCreateSerializer
        return SeekerApplicationSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        application = serializer.save()
        out = SeekerApplicationSerializer(application, context=self.get_serializer_context())
        return Response(out.data, status=status.HTTP_201_CREATED)


class SeekerApplicationDetailView(generics.RetrieveAPIView):
    """Retrieve a single Job Seeker's application and full status timeline."""

    permission_classes = (IsJobSeeker,)
    serializer_class = SeekerApplicationSerializer

    def get_queryset(self):
        return (
            Application.objects.filter(applicant=self.request.user)
            .select_related("job", "job__company", "job__category", "applicant__seeker_profile")
            .prefetch_related("job__required_skills", "status_history__changed_by")
        )


class SeekerApplicationWithdrawView(APIView):
    """Allow a Job Seeker to withdraw an active application."""

    permission_classes = (IsJobSeeker,)

    NON_WITHDRAWABLE = {
        Application.Status.WITHDRAWN,
        Application.Status.REJECTED,
        Application.Status.OFFERED,
    }

    def post(self, request, pk):
        application = (
            Application.objects.filter(pk=pk, applicant=request.user)
            .select_related("job", "job__company", "applicant__seeker_profile")
            .first()
        )
        if not application:
            return Response({"detail": "Application not found."}, status=status.HTTP_404_NOT_FOUND)

        if application.status in self.NON_WITHDRAWABLE:
            return Response(
                {
                    "detail": f"Cannot withdraw an application that is already {application.get_status_display().lower()}."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            old_status = application.status
            application.status = Application.Status.WITHDRAWN
            application.save(update_fields=["status", "updated_at"])
            ApplicationStatusHistory.objects.create(
                application=application,
                from_status=old_status,
                to_status=Application.Status.WITHDRAWN,
                changed_by=request.user,
                note="Withdrawn by candidate.",
            )

        serializer = SeekerApplicationSerializer(application, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class EmployerApplicationListView(generics.ListAPIView):
    """List applications submitted to the Employer's company jobs."""

    permission_classes = (IsEmployer,)
    serializer_class = EmployerApplicationSerializer
    filterset_fields = ("status", "job")
    ordering = ("-created_at",)

    def get_queryset(self):
        company = _get_employer_company(self.request.user)
        if not company:
            return Application.objects.none()

        qs = (
            Application.objects.filter(job__company=company)
            .select_related(
                "job",
                "applicant",
                "applicant__seeker_profile",
            )
            .prefetch_related(
                "applicant__seeker_profile__skills",
                "applicant__seeker_profile__educations",
                "applicant__seeker_profile__experiences",
                "status_history__changed_by",
            )
        )
        q = self.request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(
                Q(applicant__first_name__icontains=q)
                | Q(applicant__last_name__icontains=q)
                | Q(applicant__email__icontains=q)
                | Q(job__title__icontains=q)
            )
        return qs


class EmployerApplicationDetailUpdateView(generics.RetrieveUpdateAPIView):
    """Retrieve candidate application details or update pipeline status & notes."""

    permission_classes = (IsEmployer,)
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        company = _get_employer_company(self.request.user)
        if not company:
            return Application.objects.none()
        return (
            Application.objects.filter(job__company=company)
            .select_related("job", "applicant", "applicant__seeker_profile")
            .prefetch_related(
                "applicant__seeker_profile__skills",
                "applicant__seeker_profile__educations",
                "applicant__seeker_profile__experiences",
                "status_history__changed_by",
            )
        )

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return EmployerApplicationUpdateSerializer
        return EmployerApplicationSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", True)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        refreshed = self.get_queryset().get(pk=updated.pk)
        out = EmployerApplicationSerializer(refreshed, context=self.get_serializer_context())
        return Response(out.data, status=status.HTTP_200_OK)


class InterviewListCreateView(generics.ListCreateAPIView):
    """List interviews for the authenticated user or schedule a new one as Employer."""

    permission_classes = (permissions.IsAuthenticated,)
    filterset_fields = ("status", "interview_type")
    ordering = ("scheduled_at",)

    def get_queryset(self):
        user = self.request.user
        base = Interview.objects.select_related(
            "application",
            "application__job",
            "application__job__company",
            "application__applicant",
        )
        if user.role == User.Role.EMPLOYER:
            company = _get_employer_company(user)
            if not company:
                return Interview.objects.none()
            return base.filter(application__job__company=company)
        if user.role == User.Role.JOB_SEEKER:
            return base.filter(application__applicant=user)
        return Interview.objects.none()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return InterviewWriteSerializer
        return InterviewSerializer

    def create(self, request, *args, **kwargs):
        if request.user.role != User.Role.EMPLOYER:
            raise PermissionDenied("Only employer accounts can schedule interviews.")
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        application = serializer.validated_data.get("application")
        if not application:
            raise ValidationError({"application_id": "This field is required."})
        company = _get_employer_company(request.user)
        if not company or application.job.company_id != company.id:
            raise PermissionDenied("You can only schedule interviews for your company's applicants.")
        if application.status in {Application.Status.WITHDRAWN, Application.Status.REJECTED}:
            raise ValidationError(
                {"detail": f"Cannot schedule an interview for a {application.get_status_display().lower()} application."}
            )
        interview = serializer.save()
        out = InterviewSerializer(interview, context=self.get_serializer_context())
        return Response(out.data, status=status.HTTP_201_CREATED)


class InterviewDetailUpdateView(generics.RetrieveUpdateAPIView):
    """Retrieve or update/reschedule/cancel a scheduled interview."""

    permission_classes = (IsEmployer,)
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        company = _get_employer_company(self.request.user)
        if not company:
            return Interview.objects.none()
        return Interview.objects.filter(application__job__company=company).select_related(
            "application",
            "application__job",
            "application__job__company",
            "application__applicant",
        )

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return InterviewWriteSerializer
        return InterviewSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", True)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        out = InterviewSerializer(updated, context=self.get_serializer_context())
        return Response(out.data, status=status.HTTP_200_OK)


class JobReportCreateView(generics.CreateAPIView):
    """Allow authenticated users to report a suspicious or invalid job posting."""

    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = JobReportCreateSerializer
