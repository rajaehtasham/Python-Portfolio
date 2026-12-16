from django.db.models import Count, Q
from rest_framework import generics, permissions

from .models import Company
from .serializers import CompanySummarySerializer


class PublicCompanyListView(generics.ListAPIView):
    """Public list of hiring companies with active job counts."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = CompanySummarySerializer
    search_fields = ("name", "industry", "location", "tagline")

    def get_queryset(self):
        return Company.objects.annotate(
            open_jobs_count=Count("jobs", filter=Q(jobs__status="active"))
        ).order_by("-is_featured", "-open_jobs_count", "name")
