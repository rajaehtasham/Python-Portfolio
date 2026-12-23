"""Administrator moderation and platform analytics REST APIs."""

from django.db.models import Count, Q
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from applications.models import Application, Interview, JobReport
from companies.models import Company
from core.permissions import IsAdminRole
from jobs.models import Job, JobCategory
from notifications.models import Notification
from notifications.services import create_and_dispatch_notification


class AdminUserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    role_label = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "role",
            "role_label",
            "is_active",
            "is_email_verified",
            "date_joined",
        )
        read_only_fields = ("id", "email", "first_name", "last_name", "role", "date_joined")


class AdminCompanySerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source="owner.email", read_only=True, default=None)
    jobs_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Company
        fields = (
            "id",
            "name",
            "slug",
            "industry",
            "location",
            "owner_email",
            "is_verified",
            "is_featured",
            "jobs_count",
            "created_at",
        )
        read_only_fields = ("id", "name", "slug", "industry", "location", "created_at")


class AdminJobSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    reports_count = serializers.IntegerField(read_only=True, default=0)
    applications_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Job
        fields = (
            "id",
            "title",
            "slug",
            "company_name",
            "location",
            "status",
            "status_label",
            "is_featured",
            "reports_count",
            "applications_count",
            "published_at",
        )
        read_only_fields = ("id", "title", "slug", "location", "published_at")


class AdminJobReportSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source="job.title", read_only=True)
    job_slug = serializers.CharField(source="job.slug", read_only=True)
    job_status = serializers.CharField(source="job.status", read_only=True)
    company_name = serializers.CharField(source="job.company.name", read_only=True)
    reporter_email = serializers.EmailField(source="reporter.email", read_only=True)
    reason_label = serializers.CharField(source="get_reason_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = JobReport
        fields = (
            "id",
            "job",
            "job_title",
            "job_slug",
            "job_status",
            "company_name",
            "reporter_email",
            "reason",
            "reason_label",
            "details",
            "status",
            "status_label",
            "admin_notes",
            "created_at",
            "updated_at",
        )


class AdminAnalyticsView(APIView):
    """Platform-wide KPIs, pipeline breakdown, and category metrics for Admins."""

    permission_classes = (IsAdminRole,)

    def get(self, request):
        apps_by_status = []
        counts_map = dict(
            Application.objects.values("status").annotate(c=Count("id")).values_list("status", "c")
        )
        for value, label in Application.Status.choices:
            apps_by_status.append(
                {"status": value, "label": label, "count": counts_map.get(value, 0)}
            )

        jobs_by_category = list(
            JobCategory.objects.annotate(
                jobs_count=Count("jobs", filter=Q(jobs__status=Job.Status.ACTIVE))
            )
            .order_by("-jobs_count", "name")
            .values("id", "name", "slug", "jobs_count")
        )

        return Response(
            {
                "overview": {
                    "total_users": User.objects.count(),
                    "seekers_count": User.objects.filter(role=User.Role.JOB_SEEKER).count(),
                    "employers_count": User.objects.filter(role=User.Role.EMPLOYER).count(),
                    "active_users_count": User.objects.filter(is_active=True).count(),
                    "total_companies": Company.objects.count(),
                    "verified_companies_count": Company.objects.filter(is_verified=True).count(),
                    "total_jobs": Job.objects.count(),
                    "active_jobs_count": Job.objects.filter(status=Job.Status.ACTIVE).count(),
                    "closed_jobs_count": Job.objects.filter(status=Job.Status.CLOSED).count(),
                    "featured_jobs_count": Job.objects.filter(is_featured=True).count(),
                    "total_applications": Application.objects.count(),
                    "interviews_count": Interview.objects.count(),
                    "pending_reports_count": JobReport.objects.filter(
                        status=JobReport.Status.PENDING
                    ).count(),
                },
                "applications_by_status": apps_by_status,
                "jobs_by_category": jobs_by_category,
            },
            status=status.HTTP_200_OK,
        )


class AdminUserListView(APIView):
    permission_classes = (IsAdminRole,)

    def get(self, request):
        qs = User.objects.all().order_by("-date_joined")
        role = request.query_params.get("role", "").strip()
        q = request.query_params.get("q", "").strip()
        if role:
            qs = qs.filter(role=role)
        if q:
            qs = qs.filter(
                Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q)
            )
        return Response(AdminUserSerializer(qs[:60], many=True).data)


class AdminUserUpdateView(APIView):
    permission_classes = (IsAdminRole,)

    def patch(self, request, pk):
        user = User.objects.filter(pk=pk).first()
        if not user:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        if user.id == request.user.id and request.data.get("is_active") is False:
            return Response(
                {"detail": "You cannot deactivate your own administrator account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = AdminUserSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AdminCompanyListView(APIView):
    permission_classes = (IsAdminRole,)

    def get(self, request):
        qs = Company.objects.select_related("owner").annotate(jobs_count=Count("jobs")).order_by("-created_at")
        q = request.query_params.get("q", "").strip()
        verified = request.query_params.get("is_verified", "").strip().lower()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(industry__icontains=q) | Q(location__icontains=q))
        if verified in ("true", "false"):
            qs = qs.filter(is_verified=(verified == "true"))
        return Response(AdminCompanySerializer(qs[:60], many=True).data)


class AdminCompanyUpdateView(APIView):
    permission_classes = (IsAdminRole,)

    def patch(self, request, pk):
        company = Company.objects.select_related("owner").filter(pk=pk).first()
        if not company:
            return Response({"detail": "Company not found."}, status=status.HTTP_404_NOT_FOUND)
        was_verified = company.is_verified
        serializer = AdminCompanySerializer(company, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()

        if not was_verified and updated.is_verified and updated.owner:
            create_and_dispatch_notification(
                recipient=updated.owner,
                notification_type=Notification.Type.SYSTEM,
                title=f"{updated.name} verified!",
                message="Your company profile has been verified by a WeJob administrator.",
                link="/employer/company",
            )
        return Response(serializer.data)


class AdminJobListView(APIView):
    permission_classes = (IsAdminRole,)

    def get(self, request):
        qs = (
            Job.objects.select_related("company")
            .annotate(reports_count=Count("reports", distinct=True), applications_count=Count("applications", distinct=True))
            .order_by("-published_at")
        )
        status_filter = request.query_params.get("status", "").strip()
        q = request.query_params.get("q", "").strip()
        if status_filter:
            qs = qs.filter(status=status_filter)
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(company__name__icontains=q))
        return Response(AdminJobSerializer(qs[:60], many=True).data)


class AdminJobUpdateView(APIView):
    permission_classes = (IsAdminRole,)

    def patch(self, request, pk):
        job = Job.objects.select_related("company", "posted_by", "company__owner").filter(pk=pk).first()
        if not job:
            return Response({"detail": "Job not found."}, status=status.HTTP_404_NOT_FOUND)
        old_status = job.status
        serializer = AdminJobSerializer(job, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()

        recipient = updated.posted_by or updated.company.owner
        if old_status != updated.status and updated.status == Job.Status.CLOSED and recipient:
            create_and_dispatch_notification(
                recipient=recipient,
                notification_type=Notification.Type.SYSTEM,
                title=f"Job moderated: {updated.title}",
                message="An administrator closed this job listing during moderation review.",
                link="/employer/jobs",
            )
        return Response(serializer.data)


class AdminReportListView(APIView):
    permission_classes = (IsAdminRole,)

    def get(self, request):
        qs = JobReport.objects.select_related("job", "job__company", "reporter").order_by("-created_at")
        status_filter = request.query_params.get("status", "").strip()
        if status_filter:
            qs = qs.filter(status=status_filter)
        return Response(AdminJobReportSerializer(qs[:60], many=True).data)


class AdminReportUpdateView(APIView):
    permission_classes = (IsAdminRole,)

    def patch(self, request, pk):
        report = (
            JobReport.objects.select_related("job", "job__company", "job__posted_by", "job__company__owner", "reporter")
            .filter(pk=pk)
            .first()
        )
        if not report:
            return Response({"detail": "Report not found."}, status=status.HTTP_404_NOT_FOUND)

        close_job = bool(request.data.get("close_job", False))
        allowed_statuses = {c[0] for c in JobReport.Status.choices}
        next_status = request.data.get("status", report.status)
        if next_status not in allowed_statuses:
            return Response({"status": "Invalid report status."}, status=status.HTTP_400_BAD_REQUEST)

        report.status = next_status
        if "admin_notes" in request.data:
            report.admin_notes = request.data["admin_notes"]
        report.reviewed_by = request.user
        report.save()

        if close_job and report.job.status != Job.Status.CLOSED:
            report.job.status = Job.Status.CLOSED
            report.job.save(update_fields=["status", "updated_at"])
            recipient = report.job.posted_by or report.job.company.owner
            if recipient:
                create_and_dispatch_notification(
                    recipient=recipient,
                    notification_type=Notification.Type.SYSTEM,
                    title=f"Job closed following report: {report.job.title}",
                    message="Your job listing was closed by moderation after a user report.",
                    link="/employer/jobs",
                )

        return Response(AdminJobReportSerializer(report).data)
