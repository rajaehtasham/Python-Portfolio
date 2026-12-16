"""Views for Job Seeker profile management, resume removal, education, and experience."""

from rest_framework import generics, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsJobSeeker
from .models import Education, JobSeekerProfile, WorkExperience
from .serializers import (
    EducationSerializer,
    JobSeekerProfileSerializer,
    WorkExperienceSerializer,
)


def _get_or_create_seeker_profile(user):
    profile, _ = JobSeekerProfile.objects.get_or_create(user=user)
    return profile


class MySeekerProfileView(generics.RetrieveUpdateAPIView):
    """Retrieve or update the logged-in Job Seeker's full profile, avatar, and PDF resume."""

    permission_classes = (IsJobSeeker,)
    serializer_class = JobSeekerProfileSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_object(self):
        return _get_or_create_seeker_profile(self.request.user)


class RemoveSeekerResumeView(APIView):
    """Delete the uploaded PDF resume from the logged-in Job Seeker's profile."""

    permission_classes = (IsJobSeeker,)

    def delete(self, request):
        profile = _get_or_create_seeker_profile(request.user)
        if profile.resume:
            profile.resume.delete(save=False)
            profile.resume = None
            profile.resume_uploaded_at = None
            profile.save(update_fields=["resume", "resume_uploaded_at", "updated_at"])
        return Response({"detail": "Resume removed."}, status=status.HTTP_200_OK)


class SeekerEducationViewSet(viewsets.ModelViewSet):
    """CRUD endpoints for the logged-in Job Seeker's education entries."""

    permission_classes = (IsJobSeeker,)
    serializer_class = EducationSerializer
    pagination_class = None

    def get_queryset(self):
        profile = _get_or_create_seeker_profile(self.request.user)
        return profile.educations.all()

    def perform_create(self, serializer):
        profile = _get_or_create_seeker_profile(self.request.user)
        serializer.save(profile=profile)


class SeekerExperienceViewSet(viewsets.ModelViewSet):
    """CRUD endpoints for the logged-in Job Seeker's work experience entries."""

    permission_classes = (IsJobSeeker,)
    serializer_class = WorkExperienceSerializer
    pagination_class = None

    def get_queryset(self):
        profile = _get_or_create_seeker_profile(self.request.user)
        return profile.experiences.all()

    def perform_create(self, serializer):
        profile = _get_or_create_seeker_profile(self.request.user)
        serializer.save(profile=profile)
