from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    EmployerJobViewSet,
    PublicCategoryListView,
    PublicJobDetailView,
    PublicJobListView,
    PublicSkillListView,
    RecommendedJobsView,
)

router = DefaultRouter()
router.register("manage", EmployerJobViewSet, basename="employer-job-manage")

urlpatterns = [
    path("", PublicJobListView.as_view(), name="public-job-list"),
    path("recommended/", RecommendedJobsView.as_view(), name="recommended-job-list"),
    path("categories/", PublicCategoryListView.as_view(), name="public-category-list"),
    path("skills/", PublicSkillListView.as_view(), name="public-skill-list"),
    path("", include(router.urls)),
    path("<slug:slug>/", PublicJobDetailView.as_view(), name="public-job-detail"),
]
