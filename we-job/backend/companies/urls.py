from django.urls import path

from .views import (
    MyEmployerCompanyView,
    PublicCompanyDetailView,
    PublicCompanyListView,
)

urlpatterns = [
    path("", PublicCompanyListView.as_view(), name="public-company-list"),
    path("me/", MyEmployerCompanyView.as_view(), name="employer-company-me"),
    path("<slug:slug>/", PublicCompanyDetailView.as_view(), name="public-company-detail"),
]
