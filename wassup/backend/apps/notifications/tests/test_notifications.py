import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.conversations.services import create_group_conversation, get_or_create_direct_conversation
from apps.messaging.services import create_message

User = get_user_model()


@pytest.mark.django_db
class TestNotificationsAPI:
    def setup_method(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(
            email="alice_n@wassup.app", username="alice_n", password="StrongPassword99!"
        )
        self.bob = User.objects.create_user(
            email="bob_n@wassup.app", username="bob_n", password="StrongPassword99!"
        )

    def test_message_and_group_invite_notifications_and_read_actions(self):
        conv, _ = get_or_create_direct_conversation(self.alice, self.bob.id)
        create_message(conversation=conv, sender=self.alice, content="Hey Bob, check this!")
        create_group_conversation(creator=self.alice, name="Design Sync", member_ids=[self.bob.id])

        self.client.force_authenticate(user=self.bob)
        list_resp = self.client.get(reverse("notifications:notification-list"))
        assert list_resp.status_code == 200
        assert list_resp.data["unread_count"] == 2
        assert len(list_resp.data["results"]) == 2

        first_id = list_resp.data["results"][0]["id"]
        mark_one = self.client.post(
            reverse("notifications:notification-read", kwargs={"pk": first_id})
        )
        assert mark_one.status_code == 200
        assert mark_one.data["is_read"] is True

        mark_all = self.client.post(reverse("notifications:notification-read-all"))
        assert mark_all.status_code == 200
        assert mark_all.data["marked_read"] == 1
