from django.db.models import Count, Q
from rest_framework import generics, permissions, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from applications.models import Application
from companies.models import Company, EmployerProfile
from core.permissions import IsEmployer, IsJobSeeker
from profiles.models import JobSeekerProfile
from .filters import JobFilter
from .models import Job, JobCategory, SavedJob, Skill
from .serializers import (
    EmployerJobWriteSerializer,
    JobCardSerializer,
    JobCategorySerializer,
    JobDetailSerializer,
    RecommendedJobSerializer,
    SavedJobSerializer,
    SkillSerializer,
)


def _get_saved_job_ids(user):
    if not user or not user.is_authenticated:
        return set()
    return set(SavedJob.objects.filter(user=user).values_list("job_id", flat=True))


def _get_applied_jobs_map(user):
    if not user or not user.is_authenticated or user.role != User.Role.JOB_SEEKER:
        return {}
    return dict(Application.objects.filter(applicant=user).values_list("job_id", "id"))


class PublicJobListView(generics.ListAPIView):
    """Public paginated job listing with django-filter, search, and ordering."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = JobCardSerializer
    filterset_class = JobFilter
    search_fields = ("title", "company__name", "required_skills__name", "location")
    ordering_fields = ("published_at", "min_salary", "max_salary")
    ordering = ("-is_featured", "-published_at")

    def get_queryset(self):
        return (
            Job.objects.filter(status=Job.Status.ACTIVE)
            .select_related("company", "category")
            .prefetch_related("required_skills")
        )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["saved_job_ids"] = _get_saved_job_ids(self.request.user)
        ctx["applied_jobs_map"] = _get_applied_jobs_map(self.request.user)
        return ctx


class PublicJobDetailView(generics.RetrieveAPIView):
    """Public full detail endpoint for a single job posting."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = JobDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return (
            Job.objects.filter(status=Job.Status.ACTIVE)
            .select_related("company", "category")
            .prefetch_related("required_skills")
        )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["saved_job_ids"] = _get_saved_job_ids(self.request.user)
        ctx["applied_jobs_map"] = _get_applied_jobs_map(self.request.user)
        return ctx


class PublicCategoryListView(generics.ListAPIView):
    """Public list of job categories with active job counts."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = JobCategorySerializer
    pagination_class = None

    def get_queryset(self):
        return JobCategory.objects.annotate(
            jobs_count=Count("jobs", filter=Q(jobs__status=Job.Status.ACTIVE))
        ).order_by("name")


class PublicSkillListView(generics.ListAPIView):
    """Public searchable list of normalized skills for profile/job tagging."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = SkillSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Skill.objects.all()
        q = self.request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(name__icontains=q)
        return qs[:30]


class EmployerJobViewSet(viewsets.ModelViewSet):
    """CRUD endpoints for Employers to create, update, close, and delete their own jobs."""

    permission_classes = (IsEmployer,)
    serializer_class = EmployerJobWriteSerializer
    filterset_fields = ("status",)
    ordering = ("-created_at",)

    def _get_employer_company(self):
        profile = EmployerProfile.objects.filter(user=self.request.user).select_related("company").first()
        company = (profile.company if profile else None) or Company.objects.filter(
            owner=self.request.user
        ).first()
        return company

    def get_queryset(self):
        company = self._get_employer_company()
        if not company:
            return Job.objects.none()
        return (
            Job.objects.filter(company=company)
            .select_related("company", "category")
            .prefetch_related("required_skills")
            .annotate(applications_count=Count("applications"))
        )

    def perform_create(self, serializer):
        company = self._get_employer_company()
        if not company:
            raise ValidationError(
                {"detail": "Please complete your Company Profile before posting a job."}
            )
        serializer.save(company=company, posted_by=self.request.user)


class SavedJobListView(generics.ListAPIView):
    """List saved jobs for the authenticated Job Seeker."""

    permission_classes = (IsJobSeeker,)
    serializer_class = SavedJobSerializer

    def get_queryset(self):
        return (
            SavedJob.objects.filter(user=self.request.user)
            .select_related("job", "job__company", "job__category")
            .prefetch_related("job__required_skills")
        )


class SavedJobToggleView(APIView):
    """Bookmark or unbookmark a job for the authenticated Job Seeker."""

    permission_classes = (IsJobSeeker,)

    def post(self, request):
        job_id = request.data.get("job_id")
        if not job_id:
            return Response({"job_id": "This field is required."}, status=status.HTTP_400_BAD_REQUEST)
        job = Job.objects.filter(pk=job_id, status=Job.Status.ACTIVE).first()
        if not job:
            return Response({"detail": "Active job not found."}, status=status.HTTP_404_NOT_FOUND)

        saved_obj, created = SavedJob.objects.get_or_create(user=request.user, job=job)
        if not created:
            saved_obj.delete()
            return Response({"saved": False, "job_id": job.id}, status=status.HTTP_200_OK)
        return Response({"saved": True, "job_id": job.id}, status=status.HTTP_201_CREATED)


class SavedJobDeleteView(generics.DestroyAPIView):
    """Remove a saved job record by SavedJob ID."""

    permission_classes = (IsJobSeeker,)

    def get_queryset(self):
        return SavedJob.objects.filter(user=self.request.user)


class RecommendedJobsView(APIView):
    """Recommend active jobs ranked by skill, location, and headline overlap."""

    permission_classes = (IsJobSeeker,)

    def get(self, request):
        profile = (
            JobSeekerProfile.objects.filter(user=request.user)
            .prefetch_related("skills")
            .first()
        )
        seeker_skills = {s.name.lower(): s.name for s in profile.skills.all()} if profile else {}
        seeker_location = (profile.location or "").strip().lower() if profile else ""
        headline_tokens = {
            w.lower()
            for w in ((profile.headline or "") if profile else "").replace("/", " ").split()
            if len(w) > 2
        }

        applied_map = _get_applied_jobs_map(request.user)
        saved_ids = _get_saved_job_ids(request.user)

        active_jobs = (
            Job.objects.filter(status=Job.Status.ACTIVE)
            .exclude(id__in=applied_map.keys())
            .select_related("company", "category")
            .prefetch_related("required_skills")
        )

        scored = []
        for job in active_jobs:
            job_skills = list(job.required_skills.all())
            matched = [s.name for s in job_skills if s.name.lower() in seeker_skills]
            skill_ratio = (len(matched) / len(job_skills)) if job_skills else 0
            score = round(skill_ratio * 70)

            reasons = []
            if matched:
                reasons.append(f"Matches {len(matched)} skill{'s' if len(matched) > 1 else ''}")

            if job.workplace_type == Job.WorkplaceType.REMOTE:
                score += 15
                reasons.append("Remote friendly")
            elif seeker_location and seeker_location in (job.location or "").lower():
                score += 15
                reasons.append("Location match")

            title_tokens = {
                w.lower() for w in (job.title or "").replace("/", " ").split() if len(w) > 2
            }
            if headline_tokens & title_tokens:
                score += 15
                reasons.append("Title aligns with your headline")

            if not seeker_skills and not reasons:
                reasons.append("Add skills to your profile for personalized scoring")

            job.match_score = min(100, score)
            job.matched_skills = matched
            job.match_reason = " · ".join(reasons) if reasons else "Active marketplace role"
            scored.append(job)

        scored.sort(
            key=lambda j: (j.match_score, len(j.matched_skills), j.is_featured, j.published_at),
            reverse=True,
        )
        serializer = RecommendedJobSerializer(
            scored[:12],
            many=True,
            context={
                "request": request,
                "saved_job_ids": saved_ids,
                "applied_jobs_map": applied_map,
            },
        )
        return Response(
            {
                "has_profile_skills": bool(seeker_skills),
                "results": serializer.data,
            }
        )
