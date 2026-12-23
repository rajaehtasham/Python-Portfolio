import pytest
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from config.asgi import application

User = get_user_model()


async def _receive_until_type(comm, expected_type, max_frames=6):
    for _ in range(max_frames):
        frame = await comm.receive_json_from()
        if frame.get("type") == expected_type:
            return frame
    raise AssertionError(f"Did not receive frame of type {expected_type}")


@pytest.mark.django_db
class TestDirectMessagingREST:
    def setup_method(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(
            email="alice@wassup.app", username="alice_dm", password="StrongPassword99!"
        )
        self.bob = User.objects.create_user(
            email="bob@wassup.app", username="bob_dm", password="StrongPassword99!"
        )
        self.eve = User.objects.create_user(
            email="eve@wassup.app", username="eve_outsider", password="StrongPassword99!"
        )

    def test_create_direct_conversation_and_send_messages(self):
        self.client.force_authenticate(user=self.alice)
        create_resp = self.client.post(
            reverse("conversations:direct-create"),
            {"user_id": str(self.bob.id)},
            format="json",
        )
        assert create_resp.status_code == 201
        conv_id = create_resp.data["id"]

        dup_resp = self.client.post(
            reverse("conversations:direct-create"),
            {"user_id": str(self.bob.id)},
            format="json",
        )
        assert dup_resp.status_code == 200
        assert dup_resp.data["id"] == conv_id

        msg_resp = self.client.post(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": conv_id}),
            {"content": "Hello Bob from Phase 4!"},
            format="json",
        )
        assert msg_resp.status_code == 201
        assert msg_resp.data["content"] == "Hello Bob from Phase 4!"

        self.client.force_authenticate(user=self.bob)
        history_resp = self.client.get(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": conv_id})
        )
        assert history_resp.status_code == 200
        assert len(history_resp.data["results"]) == 1
        assert history_resp.data["results"][0]["content"] == "Hello Bob from Phase 4!"

        self.client.force_authenticate(user=self.eve)
        eve_conv = self.client.get(
            reverse("conversations:conversation-detail", kwargs={"pk": conv_id})
        )
        assert eve_conv.status_code == 403

        eve_msgs = self.client.get(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": conv_id})
        )
        assert eve_msgs.status_code == 403


@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
async def test_websocket_auth_and_realtime_message_delivery():
    from asgiref.sync import sync_to_async
    from apps.conversations.services import get_or_create_direct_conversation

    alice = await sync_to_async(User.objects.create_user)(
        email="alice_ws@wassup.app", username="alice_ws", password="StrongPassword99!"
    )
    bob = await sync_to_async(User.objects.create_user)(
        email="bob_ws@wassup.app", username="bob_ws", password="StrongPassword99!"
    )
    conv, _ = await sync_to_async(get_or_create_direct_conversation)(alice, bob.id)

    unauth_comm = WebsocketCommunicator(application, "/ws/chat/")
    connected, _ = await unauth_comm.connect()
    assert connected is False
    await unauth_comm.disconnect()

    alice_token = str(AccessToken.for_user(alice))
    bob_token = str(AccessToken.for_user(bob))

    alice_comm = WebsocketCommunicator(application, f"/ws/chat/?token={alice_token}")
    bob_comm = WebsocketCommunicator(application, f"/ws/chat/?token={bob_token}")

    ok_a, _ = await alice_comm.connect()
    ok_b, _ = await bob_comm.connect()
    assert ok_a is True
    assert ok_b is True

    ready_a = await _receive_until_type(alice_comm, "connection.ready")
    ready_b = await _receive_until_type(bob_comm, "connection.ready")
    assert ready_a["type"] == "connection.ready"
    assert ready_b["type"] == "connection.ready"

    await alice_comm.send_json_to(
        {
            "type": "message.send",
            "conversation_id": str(conv.id),
            "content": "Live WebSocket ping!",
        }
    )

    msg_a = await _receive_until_type(alice_comm, "message.new")
    msg_b = await _receive_until_type(bob_comm, "message.new")
    assert msg_a["payload"]["content"] == "Live WebSocket ping!"
    assert msg_b["payload"]["content"] == "Live WebSocket ping!"

    await alice_comm.disconnect()
    await bob_comm.disconnect()
