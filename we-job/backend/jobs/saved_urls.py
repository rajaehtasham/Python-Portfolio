from django.urls import path

from .views import SavedJobDeleteView, SavedJobListView, SavedJobToggleView

urlpatterns = [
    path("", SavedJobListView.as_view(), name="saved-job-list"),
    path("toggle/", SavedJobToggleView.as_view(), name="saved-job-toggle"),
    path("<int:pk>/", SavedJobDeleteView.as_view(), name="saved-job-delete"),
]
