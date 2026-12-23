import pytest
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.contacts.models import UserBlock
from apps.conversations.services import create_group_conversation, get_or_create_direct_conversation
from apps.messaging.services import create_message

User = get_user_model()


class SecurityAndQueryOptimizationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(
            email="alice_sec@wassup.app", username="alice_sec", password="StrongPassword99!"
        )
        self.bob = User.objects.create_user(
            email="bob_sec@wassup.app", username="bob_sec", password="StrongPassword99!"
        )
        self.outsider = User.objects.create_user(
            email="eve_sec@wassup.app", username="eve_sec", password="StrongPassword99!"
        )

    def test_blocked_user_cannot_start_direct_conversation(self):
        UserBlock.objects.create(blocker=self.bob, blocked=self.alice)
        self.client.force_authenticate(user=self.alice)
        resp = self.client.post(
            reverse("conversations:direct-create"),
            {"user_id": str(self.bob.id)},
            format="json",
        )
        assert resp.status_code == 403

    def test_outsider_blocked_from_all_private_conversation_actions(self):
        conv, _ = get_or_create_direct_conversation(self.alice, self.bob.id)
        msg = create_message(conversation=conv, sender=self.alice, content="Private secret")

        self.client.force_authenticate(user=self.outsider)

        assert (
            self.client.get(reverse("conversations:conversation-detail", kwargs={"pk": conv.id})).status_code
            == 403
        )
        assert (
            self.client.patch(
                reverse("conversations:conversation-preferences", kwargs={"pk": conv.id}),
                {"is_muted": True},
                format="json",
            ).status_code
            == 404
        )
        assert (
            self.client.post(reverse("conversations:conversation-read", kwargs={"pk": conv.id})).status_code
            == 403
        )
        assert (
            self.client.get(
                reverse("messaging:conversation-media", kwargs={"conversation_id": conv.id})
            ).status_code
            == 403
        )
        assert (
            self.client.post(
                reverse("messaging:message-react", kwargs={"message_id": msg.id}),
                {"emoji": "👍"},
                format="json",
            ).status_code
            == 403
        )
        assert (
            self.client.delete(reverse("messaging:message-detail", kwargs={"message_id": msg.id})).status_code
            == 403
        )

    def test_conversation_list_avoids_n_plus_one_queries(self):
        # Create 5 conversations with messages
        for idx in range(5):
            peer = User.objects.create_user(
                email=f"peer_{idx}@wassup.app",
                username=f"peer_{idx}",
                password="StrongPassword99!",
            )
            conv, _ = get_or_create_direct_conversation(self.alice, peer.id)
            create_message(conversation=conv, sender=peer, content=f"Msg {idx}")

        create_group_conversation(creator=self.alice, name="Team", member_ids=[self.bob.id])

        self.client.force_authenticate(user=self.alice)
        # Constant 3 queries regardless of 6 conversations (conversations + participants + messages prefetch)
        with self.assertNumQueries(3):
            resp = self.client.get(reverse("conversations:conversation-list"))
            assert resp.status_code == 200
            assert len(resp.data) == 6


@pytest.mark.django_db
def test_openapi_schema_and_swagger_docs():
    client = APIClient()
    schema_resp = client.get(reverse("schema"))
    assert schema_resp.status_code == 200
    docs_resp = client.get(reverse("swagger-ui"))
    assert docs_resp.status_code == 200
