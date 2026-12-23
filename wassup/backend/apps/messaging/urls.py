from django.urls import path

from .views import (
    ConversationMessageListCreateView,
    ConversationSharedMediaView,
    MessageAttachmentDownloadView,
    MessageDetailView,
    MessageReactionToggleView,
)

app_name = "messaging"

urlpatterns = [
    path(
        "conversations/<uuid:conversation_id>/messages/",
        ConversationMessageListCreateView.as_view(),
        name="conversation-messages",
    ),
    path(
        "conversations/<uuid:conversation_id>/media/",
        ConversationSharedMediaView.as_view(),
        name="conversation-media",
    ),
    path(
        "messages/<uuid:message_id>/",
        MessageDetailView.as_view(),
        name="message-detail",
    ),
    path(
        "messages/<uuid:message_id>/react/",
        MessageReactionToggleView.as_view(),
        name="message-react",
    ),
    path(
        "messages/<uuid:message_id>/attachment/",
        MessageAttachmentDownloadView.as_view(),
        name="message-attachment",
    ),
]
