from django.db.models import Q
from rest_framework import generics, permissions

from .models import Job, Skill
from .serializers import JobCardSerializer, SkillSerializer


class PublicJobListView(generics.ListAPIView):
    """Public paginated job listing with keyword, location, category, and type filters."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = JobCardSerializer

    def get_queryset(self):
        qs = (
            Job.objects.filter(status=Job.Status.ACTIVE)
            .select_related("company", "category")
            .prefetch_related("required_skills")
        )

        q = self.request.query_params.get("q", "").strip()
        if q:
            qs = qs.filter(
                Q(title__icontains=q)
                | Q(company__name__icontains=q)
                | Q(required_skills__name__icontains=q)
                | Q(location__icontains=q)
            ).distinct()

        location = self.request.query_params.get("location", "").strip()
        if location:
            qs = qs.filter(location__icontains=location)

        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(category__slug=category)

        workplace_type = self.request.query_params.get("workplace_type", "").strip()
        if workplace_type:
            qs = qs.filter(workplace_type=workplace_type)

        employment_type = self.request.query_params.get("employment_type", "").strip()
        if employment_type:
            qs = qs.filter(employment_type=employment_type)

        experience_level = self.request.query_params.get("experience_level", "").strip()
        if experience_level:
            qs = qs.filter(experience_level=experience_level)

        return qs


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
