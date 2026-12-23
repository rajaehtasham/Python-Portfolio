import pytest
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from config.asgi import application

User = get_user_model()


async def _receive_until_type(comm, expected_type, max_frames=8):
    for _ in range(max_frames):
        frame = await comm.receive_json_from()
        if frame.get("type") == expected_type:
            return frame
    raise AssertionError(f"Did not receive frame of type {expected_type}")


@pytest.mark.django_db
class TestGroupConversationsAndPermissions:
    def setup_method(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(
            email="owner@wassup.app", username="owner_grp", password="StrongPassword99!"
        )
        self.member = User.objects.create_user(
            email="member@wassup.app", username="member_grp", password="StrongPassword99!"
        )
        self.extra = User.objects.create_user(
            email="extra@wassup.app", username="extra_grp", password="StrongPassword99!"
        )

    def test_group_lifecycle_and_role_permissions(self):
        self.client.force_authenticate(user=self.owner)
        create_resp = self.client.post(
            reverse("conversations:group-create"),
            {
                "name": "Engineering",
                "description": "Core backend team",
                "member_ids": [str(self.member.id)],
            },
            format="json",
        )
        assert create_resp.status_code == 201
        group_id = create_resp.data["id"]
        assert create_resp.data["my_role"] == "owner"
        assert len(create_resp.data["participants"]) == 2

        # Regular member cannot rename group or add members
        self.client.force_authenticate(user=self.member)
        member_patch = self.client.patch(
            reverse("conversations:conversation-detail", kwargs={"pk": group_id}),
            {"name": "Hacked"},
            format="json",
        )
        assert member_patch.status_code == 403

        member_add = self.client.post(
            reverse("conversations:group-member-add", kwargs={"pk": group_id}),
            {"member_ids": [str(self.extra.id)]},
            format="json",
        )
        assert member_add.status_code == 403

        # Owner can rename group and add extra member
        self.client.force_authenticate(user=self.owner)
        owner_patch = self.client.patch(
            reverse("conversations:conversation-detail", kwargs={"pk": group_id}),
            {"name": "Core Engineering"},
            format="json",
        )
        assert owner_patch.status_code == 200
        assert owner_patch.data["display_name"] == "Core Engineering"

        add_resp = self.client.post(
            reverse("conversations:group-member-add", kwargs={"pk": group_id}),
            {"member_ids": [str(self.extra.id)]},
            format="json",
        )
        assert add_resp.status_code == 200
        assert len(add_resp.data["participants"]) == 3

        # Member cannot delete the group
        self.client.force_authenticate(user=self.member)
        del_fail = self.client.delete(
            reverse("conversations:conversation-detail", kwargs={"pk": group_id})
        )
        assert del_fail.status_code == 403

        # Member can remove themselves (leave)
        leave_resp = self.client.delete(
            reverse(
                "conversations:group-member-manage",
                kwargs={"pk": group_id, "user_id": self.member.id},
            )
        )
        assert leave_resp.status_code == 204

        # Owner can delete the group
        self.client.force_authenticate(user=self.owner)
        del_ok = self.client.delete(
            reverse("conversations:conversation-detail", kwargs={"pk": group_id})
        )
        assert del_ok.status_code == 204


@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
async def test_realtime_typing_presence_and_read_receipts():
    from asgiref.sync import sync_to_async
    from apps.conversations.services import get_or_create_direct_conversation

    alice = await sync_to_async(User.objects.create_user)(
        email="alice_rt@wassup.app", username="alice_rt", password="StrongPassword99!"
    )
    bob = await sync_to_async(User.objects.create_user)(
        email="bob_rt@wassup.app", username="bob_rt", password="StrongPassword99!"
    )
    conv, _ = await sync_to_async(get_or_create_direct_conversation)(alice, bob.id)

    alice_comm = WebsocketCommunicator(
        application, f"/ws/chat/?token={AccessToken.for_user(alice)}"
    )
    bob_comm = WebsocketCommunicator(
        application, f"/ws/chat/?token={AccessToken.for_user(bob)}"
    )

    assert (await alice_comm.connect())[0] is True
    ready_a = await alice_comm.receive_json_from()
    assert ready_a["type"] == "connection.ready"
    pres_a_self = await alice_comm.receive_json_from()
    assert pres_a_self["type"] == "presence.update"

    assert (await bob_comm.connect())[0] is True
    ready_b = await bob_comm.receive_json_from()
    assert ready_b["type"] == "connection.ready"
    pres_b_self = await bob_comm.receive_json_from()
    assert pres_b_self["type"] == "presence.update"

    # Alice sees Bob come online
    pres_on_a = await alice_comm.receive_json_from()
    assert pres_on_a["type"] == "presence.update"
    assert pres_on_a["payload"]["user_id"] == str(bob.id)
    assert pres_on_a["payload"]["is_online"] is True

    # Typing start
    await alice_comm.send_json_to(
        {"type": "typing.start", "conversation_id": str(conv.id)}
    )
    _ = await alice_comm.receive_json_from()
    typing_b = await bob_comm.receive_json_from()
    assert typing_b["type"] == "typing.update"
    assert typing_b["payload"]["is_typing"] is True

    # Alice sends message, Bob receives notification & message, then marks read
    await alice_comm.send_json_to(
        {"type": "message.send", "conversation_id": str(conv.id), "content": "Did you see this?"}
    )
    msg_a = await _receive_until_type(alice_comm, "message.new")
    msg_b = await _receive_until_type(bob_comm, "message.new")
    assert msg_a["payload"]["content"] == "Did you see this?"
    assert msg_b["payload"]["content"] == "Did you see this?"

    await bob_comm.send_json_to({"type": "message.read", "conversation_id": str(conv.id)})
    receipt_a = await _receive_until_type(alice_comm, "message.read_receipt")
    assert receipt_a["payload"]["reader_id"] == str(bob.id)

    await alice_comm.disconnect()
    await bob_comm.disconnect()
