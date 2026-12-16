from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    MySeekerProfileView,
    RemoveSeekerResumeView,
    SeekerEducationViewSet,
    SeekerExperienceViewSet,
)

router = DefaultRouter()
router.register("me/education", SeekerEducationViewSet, basename="seeker-education")
router.register("me/experience", SeekerExperienceViewSet, basename="seeker-experience")

urlpatterns = [
    path("me/", MySeekerProfileView.as_view(), name="seeker-profile-me"),
    path("me/resume/", RemoveSeekerResumeView.as_view(), name="seeker-profile-resume-delete"),
    path("", include(router.urls)),
]
