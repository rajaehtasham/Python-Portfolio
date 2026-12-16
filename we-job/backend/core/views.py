from django.conf import settings
from django.db import connection
from django.db.models import Count, Q
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from companies.models import Company
from companies.serializers import CompanySummarySerializer
from jobs.models import Job, JobCategory
from jobs.serializers import JobCardSerializer, JobCategorySerializer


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
