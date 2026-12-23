from django.urls import path

from .views import BlockListCreateView, UnblockUserView

app_name = "contacts"

urlpatterns = [
    path("blocks/", BlockListCreateView.as_view(), name="block-list-create"),
    path("blocks/<uuid:user_id>/", UnblockUserView.as_view(), name="unblock-user"),
]
