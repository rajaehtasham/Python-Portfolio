from django.urls import path

from .views import PublicJobListView, PublicSkillListView

urlpatterns = [
    path("", PublicJobListView.as_view(), name="public-job-list"),
    path("skills/", PublicSkillListView.as_view(), name="public-skill-list"),
]
