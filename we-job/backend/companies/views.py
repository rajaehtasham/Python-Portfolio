from django.db.models import Count, Q
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsEmployer
from .models import Company, EmployerProfile
from .serializers import (
    CompanyDetailSerializer,
    CompanySummarySerializer,
    CompanyWriteSerializer,
)


class PublicCompanyListView(generics.ListAPIView):
    """Public list of hiring companies with active job counts."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = CompanySummarySerializer
    search_fields = ("name", "industry", "location", "tagline")

    def get_queryset(self):
        return Company.objects.annotate(
            open_jobs_count=Count("jobs", filter=Q(jobs__status="active"))
        ).order_by("-is_featured", "-open_jobs_count", "name")


class PublicCompanyDetailView(generics.RetrieveAPIView):
    """Public detail page for a company including its active open vacancies."""

    permission_classes = (permissions.AllowAny,)
    serializer_class = CompanyDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return Company.objects.annotate(
            open_jobs_count=Count("jobs", filter=Q(jobs__status="active"))
        )


class MyEmployerCompanyView(APIView):
    """Retrieve, create, or update the logged-in Employer's company profile."""

    permission_classes = (IsEmployer,)
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def _get_employer_and_company(self, user):
        employer_profile, _ = EmployerProfile.objects.get_or_create(user=user)
        company = employer_profile.company or Company.objects.filter(owner=user).first()
        if company and not employer_profile.company:
            employer_profile.company = company
            employer_profile.save(update_fields=["company", "updated_at"])
        return employer_profile, company

    def get(self, request):
        employer_profile, company = self._get_employer_and_company(request.user)
        return Response(
            {
                "employer_job_title": employer_profile.job_title,
                "employer_phone": employer_profile.phone,
                "company": (
                    CompanyWriteSerializer(company, context={"request": request}).data
                    if company
                    else None
                ),
            },
            status=status.HTTP_200_OK,
        )

    def _save_company(self, request):
        employer_profile, company = self._get_employer_and_company(request.user)

        job_title = request.data.get("employer_job_title")
        phone = request.data.get("employer_phone")
        profile_updated = False
        if job_title is not None:
            employer_profile.job_title = str(job_title).strip()
            profile_updated = True
        if phone is not None:
            employer_profile.phone = str(phone).strip()
            profile_updated = True

        serializer = CompanyWriteSerializer(
            instance=company,
            data=request.data,
            partial=bool(company),
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        saved_company = serializer.save(owner=request.user)

        if employer_profile.company_id != saved_company.id:
            employer_profile.company = saved_company
            profile_updated = True
        if profile_updated:
            employer_profile.save()

        return Response(
            {
                "employer_job_title": employer_profile.job_title,
                "employer_phone": employer_profile.phone,
                "company": CompanyWriteSerializer(
                    saved_company, context={"request": request}
                ).data,
            },
            status=status.HTTP_200_OK if company else status.HTTP_201_CREATED,
        )

    def post(self, request):
        return self._save_company(request)

    def patch(self, request):
        return self._save_company(request)

    def put(self, request):
        return self._save_company(request)
