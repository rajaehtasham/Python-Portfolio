from django.urls import path

from .views import (
    ConversationDetailView,
    ConversationListCreateView,
    ConversationSendMessageView,
)

urlpatterns = [
    path("conversations/", ConversationListCreateView.as_view(), name="conversation-list-create"),
    path("conversations/<int:pk>/", ConversationDetailView.as_view(), name="conversation-detail"),
    path(
        "conversations/<int:pk>/send/",
        ConversationSendMessageView.as_view(),
        name="conversation-send-message",
    ),
]
