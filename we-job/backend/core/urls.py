from django.urls import path

from .views import DashboardSummaryView, HealthCheckView, LandingSummaryView

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="api-health"),
    path("public/landing/", LandingSummaryView.as_view(), name="api-public-landing"),
    path("dashboard/summary/", DashboardSummaryView.as_view(), name="api-dashboard-summary"),
]
