from django.urls import path

from .admin_views import (
    AdminAnalyticsView,
    AdminCompanyListView,
    AdminCompanyUpdateView,
    AdminJobListView,
    AdminJobUpdateView,
    AdminReportListView,
    AdminReportUpdateView,
    AdminUserListView,
    AdminUserUpdateView,
)

urlpatterns = [
    path("analytics/", AdminAnalyticsView.as_view(), name="admin-analytics"),
    path("users/", AdminUserListView.as_view(), name="admin-user-list"),
    path("users/<int:pk>/", AdminUserUpdateView.as_view(), name="admin-user-update"),
    path("companies/", AdminCompanyListView.as_view(), name="admin-company-list"),
    path("companies/<int:pk>/", AdminCompanyUpdateView.as_view(), name="admin-company-update"),
    path("jobs/", AdminJobListView.as_view(), name="admin-job-list"),
    path("jobs/<int:pk>/", AdminJobUpdateView.as_view(), name="admin-job-update"),
    path("reports/", AdminReportListView.as_view(), name="admin-report-list"),
    path("reports/<int:pk>/", AdminReportUpdateView.as_view(), name="admin-report-update"),
]
