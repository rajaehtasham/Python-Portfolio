from django.urls import path

from .views import (
    EmployerApplicationDetailUpdateView,
    EmployerApplicationListView,
    InterviewDetailUpdateView,
    InterviewListCreateView,
    JobReportCreateView,
    SeekerApplicationDetailView,
    SeekerApplicationListCreateView,
    SeekerApplicationWithdrawView,
)

urlpatterns = [
    path("", SeekerApplicationListCreateView.as_view(), name="seeker-application-list-create"),
    path("reports/", JobReportCreateView.as_view(), name="job-report-create"),
    path("interviews/", InterviewListCreateView.as_view(), name="interview-list-create"),
    path("interviews/<int:pk>/", InterviewDetailUpdateView.as_view(), name="interview-detail-update"),
    path("<int:pk>/", SeekerApplicationDetailView.as_view(), name="seeker-application-detail"),
    path(
        "<int:pk>/withdraw/",
        SeekerApplicationWithdrawView.as_view(),
        name="seeker-application-withdraw",
    ),
    path("employer/", EmployerApplicationListView.as_view(), name="employer-application-list"),
    path(
        "employer/<int:pk>/",
        EmployerApplicationDetailUpdateView.as_view(),
        name="employer-application-detail",
    ),
]
