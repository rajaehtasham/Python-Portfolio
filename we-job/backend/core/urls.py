from django.urls import path

from .views import HealthCheckView, LandingSummaryView

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="api-health"),
    path("public/landing/", LandingSummaryView.as_view(), name="api-public-landing"),
]
