from django.urls import path

from .views import ConversationMessageListCreateView

app_name = "messaging"

urlpatterns = [
    path(
        "conversations/<uuid:conversation_id>/messages/",
        ConversationMessageListCreateView.as_view(),
        name="conversation-messages",
    ),
]
