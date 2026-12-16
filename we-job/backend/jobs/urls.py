from django.urls import path

from .views import PublicJobListView

urlpatterns = [
    path("", PublicJobListView.as_view(), name="public-job-list"),
]
