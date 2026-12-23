from django.conf import settings
from django.db import connection
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from applications.models import Application, Interview
from applications.serializers import (
    EmployerApplicationSerializer,
    InterviewSerializer,
    SeekerApplicationSerializer,
)
from companies.models import Company, EmployerProfile
from companies.serializers import CompanySummarySerializer
from jobs.models import Job, JobCategory, SavedJob
from jobs.serializers import JobCardSerializer, JobCategorySerializer
from messaging.models import Message
from notifications.models import Notification
from profiles.models import JobSeekerProfile


class HealthCheckView(APIView):
    """Lightweight service health endpoint verifying API and database connectivity."""

    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()

        return Response(
            {
                "status": "ok",
                "service": "wejob-api",
                "database_engine": settings.DB_ENGINE,
            },
            status=status.HTTP_200_OK,
        )


class LandingSummaryView(APIView):
    """Aggregated public data powering the WeJob Landing Page."""

    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        active_jobs_qs = (
            Job.objects.filter(status=Job.Status.ACTIVE)
            .select_related("company", "category")
            .prefetch_related("required_skills")
        )

        featured_jobs = list(active_jobs_qs.filter(is_featured=True)[:6])
        if len(featured_jobs) < 6:
            existing_ids = [job.id for job in featured_jobs]
            extra_jobs = list(active_jobs_qs.exclude(id__in=existing_ids)[: 6 - len(featured_jobs)])
            featured_jobs.extend(extra_jobs)

        categories = JobCategory.objects.annotate(
            jobs_count=Count("jobs", filter=Q(jobs__status=Job.Status.ACTIVE))
        ).order_by("-jobs_count", "name")[:6]

        featured_companies = (
            Company.objects.annotate(
                open_jobs_count=Count("jobs", filter=Q(jobs__status=Job.Status.ACTIVE))
            )
            .filter(is_featured=True)
            .order_by("-open_jobs_count", "name")[:6]
        )

        stats = {
            "active_jobs_count": active_jobs_qs.count(),
            "companies_count": Company.objects.count(),
            "categories_count": JobCategory.objects.count(),
            "remote_jobs_count": active_jobs_qs.filter(workplace_type=Job.WorkplaceType.REMOTE).count(),
        }

        context = {"request": request}
        return Response(
            {
                "stats": stats,
                "categories": JobCategorySerializer(categories, many=True, context=context).data,
                "featured_jobs": JobCardSerializer(featured_jobs, many=True, context=context).data,
                "featured_companies": CompanySummarySerializer(
                    featured_companies, many=True, context=context
                ).data,
            },
            status=status.HTTP_200_OK,
        )


def _compute_seeker_profile_completion(profile):
    if not profile:
        return 0
    checks = [
        bool(profile.headline.strip()),
        bool(profile.bio.strip()),
        bool(profile.location.strip()),
        bool(profile.resume),
        profile.skills.exists(),
        profile.experiences.exists() or profile.educations.exists(),
    ]
    return round((sum(checks) / len(checks)) * 100)


class DashboardSummaryView(APIView):
    """Role-aware workspace dashboard metrics, upcoming interviews, and recent activity."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        user = request.user
        now = timezone.now()
        unread_notifications = Notification.objects.filter(recipient=user, is_read=False).count()
        unread_messages = (
            Message.objects.filter(is_read=False)
            .filter(Q(conversation__employer=user) | Q(conversation__candidate=user))
            .exclude(sender=user)
            .count()
        )
        context = {"request": request}

        if user.role == User.Role.JOB_SEEKER:
            apps_qs = (
                Application.objects.filter(applicant=user)
                .select_related("job", "job__company", "job__category", "applicant__seeker_profile")
                .prefetch_related("job__required_skills", "status_history__changed_by")
            )
            interviews_qs = Interview.objects.filter(
                application__applicant=user,
                scheduled_at__gte=now,
                status__in=[Interview.Status.SCHEDULED, Interview.Status.RESCHEDULED],
            ).select_related("application", "application__job", "application__job__company", "application__applicant")
            profile = (
                JobSeekerProfile.objects.filter(user=user)
                .prefetch_related("skills", "experiences", "educations")
                .first()
            )
            return Response(
                {
                    "role": user.role,
                    "stats": {
                        "applications_total": apps_qs.count(),
                        "applications_active": apps_qs.exclude(
                            status__in=[Application.Status.REJECTED, Application.Status.WITHDRAWN]
                        ).count(),
                        "interviews_upcoming": interviews_qs.count(),
                        "saved_jobs_count": SavedJob.objects.filter(user=user).count(),
                        "unread_notifications": unread_notifications,
                        "unread_messages": unread_messages,
                        "profile_completion": _compute_seeker_profile_completion(profile),
                    },
                    "recent_applications": SeekerApplicationSerializer(
                        apps_qs[:5], many=True, context=context
                    ).data,
                    "upcoming_interviews": InterviewSerializer(
                        interviews_qs[:5], many=True, context=context
                    ).data,
                },
                status=status.HTTP_200_OK,
            )

        if user.role == User.Role.EMPLOYER:
            emp_profile = EmployerProfile.objects.filter(user=user).select_related("company").first()
            company = (emp_profile.company if emp_profile else None) or Company.objects.filter(
                owner=user
            ).first()
            jobs_qs = Job.objects.filter(company=company) if company else Job.objects.none()
            apps_qs = (
                Application.objects.filter(job__company=company)
                .select_related("job", "applicant", "applicant__seeker_profile")
                .prefetch_related(
                    "applicant__seeker_profile__skills",
                    "applicant__seeker_profile__educations",
                    "applicant__seeker_profile__experiences",
                    "status_history__changed_by",
                )
                if company
                else Application.objects.none()
            )
            interviews_qs = (
                Interview.objects.filter(
                    application__job__company=company,
                    scheduled_at__gte=now,
                    status__in=[Interview.Status.SCHEDULED, Interview.Status.RESCHEDULED],
                ).select_related(
                    "application",
                    "application__job",
                    "application__job__company",
                    "application__applicant",
                )
                if company
                else Interview.objects.none()
            )
            return Response(
                {
                    "role": user.role,
                    "has_company_profile": bool(company),
                    "stats": {
                        "active_jobs_count": jobs_qs.filter(status=Job.Status.ACTIVE).count(),
                        "total_jobs_count": jobs_qs.count(),
                        "total_applicants": apps_qs.count(),
                        "shortlisted_count": apps_qs.filter(
                            status__in=[
                                Application.Status.SHORTLISTED,
                                Application.Status.INTERVIEW_SCHEDULED,
                                Application.Status.OFFERED,
                            ]
                        ).count(),
                        "interviews_upcoming": interviews_qs.count(),
                        "unread_notifications": unread_notifications,
                        "unread_messages": unread_messages,
                    },
                    "recent_applications": EmployerApplicationSerializer(
                        apps_qs[:5], many=True, context=context
                    ).data,
                    "upcoming_interviews": InterviewSerializer(
                        interviews_qs[:5], many=True, context=context
                    ).data,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {
                "role": user.role,
                "stats": {
                    "users_count": User.objects.count(),
                    "companies_count": Company.objects.count(),
                    "active_jobs_count": Job.objects.filter(status=Job.Status.ACTIVE).count(),
                    "applications_count": Application.objects.count(),
                    "unread_notifications": unread_notifications,
                },
                "recent_applications": [],
                "upcoming_interviews": [],
            },
            status=status.HTTP_200_OK,
        )
