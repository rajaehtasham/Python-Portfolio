from django.urls import path

from .views import (
    ConversationDetailView,
    ConversationListView,
    DirectConversationCreateView,
)

app_name = "conversations"

urlpatterns = [
    path("", ConversationListView.as_view(), name="conversation-list"),
    path("direct/", DirectConversationCreateView.as_view(), name="direct-create"),
    path("<uuid:pk>/", ConversationDetailView.as_view(), name="conversation-detail"),
]
