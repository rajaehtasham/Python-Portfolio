from django.urls import path

from .views import (
    ConversationDetailView,
    ConversationListView,
    ConversationMarkReadView,
    ConversationPreferencesView,
    DirectConversationCreateView,
    GroupConversationCreateView,
    GroupMemberAddView,
    GroupMemberManageView,
)

app_name = "conversations"

urlpatterns = [
    path("", ConversationListView.as_view(), name="conversation-list"),
    path("direct/", DirectConversationCreateView.as_view(), name="direct-create"),
    path("groups/", GroupConversationCreateView.as_view(), name="group-create"),
    path("<uuid:pk>/", ConversationDetailView.as_view(), name="conversation-detail"),
    path("<uuid:pk>/preferences/", ConversationPreferencesView.as_view(), name="conversation-preferences"),
    path("<uuid:pk>/members/", GroupMemberAddView.as_view(), name="group-member-add"),
    path(
        "<uuid:pk>/members/<uuid:user_id>/",
        GroupMemberManageView.as_view(),
        name="group-member-manage",
    ),
    path("<uuid:pk>/read/", ConversationMarkReadView.as_view(), name="conversation-read"),
]
