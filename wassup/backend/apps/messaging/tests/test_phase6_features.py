from io import BytesIO

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from apps.conversations.services import get_or_create_direct_conversation

User = get_user_model()


def _png_file(name="photo.png"):
    buf = BytesIO()
    Image.new("RGB", (32, 32), color=(18, 183, 106)).save(buf, format="PNG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/png")


@pytest.mark.django_db
class TestPhase6MessagingFeatures:
    def setup_method(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(
            email="alice_6@wassup.app", username="alice_6", password="StrongPassword99!"
        )
        self.bob = User.objects.create_user(
            email="bob_6@wassup.app", username="bob_6", password="StrongPassword99!"
        )
        self.outsider = User.objects.create_user(
            email="eve_6@wassup.app", username="eve_6", password="StrongPassword99!"
        )
        self.conv, _ = get_or_create_direct_conversation(self.alice, self.bob.id)

    def test_file_upload_validation_and_secure_access(self):
        self.client.force_authenticate(user=self.alice)

        # Reject executable / unsupported file types
        bad_file = SimpleUploadedFile("script.sh", b"#!/bin/sh", content_type="text/x-sh")
        bad_resp = self.client.post(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": self.conv.id}),
            {"content": "bad", "attachment": bad_file},
            format="multipart",
        )
        assert bad_resp.status_code == 400

        # Valid image + document uploads succeed
        img_resp = self.client.post(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": self.conv.id}),
            {"content": "Screenshot", "attachment": _png_file()},
            format="multipart",
        )
        assert img_resp.status_code == 201
        assert img_resp.data["attachment_type"] == "image"
        msg_id = img_resp.data["id"]

        doc_file = SimpleUploadedFile("notes.pdf", b"%PDF-1.4 content", content_type="application/pdf")
        doc_resp = self.client.post(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": self.conv.id}),
            {"content": "Spec PDF", "attachment": doc_file},
            format="multipart",
        )
        assert doc_resp.status_code == 201
        assert doc_resp.data["attachment_type"] == "document"

        # Shared media gallery returns 1 image and 1 document
        media_resp = self.client.get(
            reverse("messaging:conversation-media", kwargs={"conversation_id": self.conv.id})
        )
        assert media_resp.status_code == 200
        assert len(media_resp.data["images"]) == 1
        assert len(media_resp.data["documents"]) == 1

        # Bob can download attachment, outsider gets 403
        self.client.force_authenticate(user=self.bob)
        ok_dl = self.client.get(
            reverse("messaging:message-attachment", kwargs={"message_id": msg_id})
        )
        assert ok_dl.status_code == 200

        self.client.force_authenticate(user=self.outsider)
        denied_dl = self.client.get(
            reverse("messaging:message-attachment", kwargs={"message_id": msg_id})
        )
        assert denied_dl.status_code == 403

    def test_edit_delete_reactions_search_and_preferences(self):
        self.client.force_authenticate(user=self.alice)
        msg_resp = self.client.post(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": self.conv.id}),
            {"content": "Original text"},
            format="json",
        )
        msg_id = msg_resp.data["id"]

        # Bob cannot edit Alice's message
        self.client.force_authenticate(user=self.bob)
        bob_edit = self.client.patch(
            reverse("messaging:message-detail", kwargs={"message_id": msg_id}),
            {"content": "Tampered"},
            format="json",
        )
        assert bob_edit.status_code == 403

        # Bob can react to Alice's message
        react_resp = self.client.post(
            reverse("messaging:message-react", kwargs={"message_id": msg_id}),
            {"emoji": "🔥"},
            format="json",
        )
        assert react_resp.status_code == 200
        assert react_resp.data["reactions"][0]["emoji"] == "🔥"

        # Alice edits own message
        self.client.force_authenticate(user=self.alice)
        edit_resp = self.client.patch(
            reverse("messaging:message-detail", kwargs={"message_id": msg_id}),
            {"content": "Updated searchable phrase"},
            format="json",
        )
        assert edit_resp.status_code == 200
        assert edit_resp.data["is_edited"] is True

        # Search finds updated message
        search_resp = self.client.get(
            reverse("messaging:conversation-messages", kwargs={"conversation_id": self.conv.id}),
            {"q": "searchable"},
        )
        assert len(search_resp.data["results"]) == 1

        # Preferences: mute, pin, archive
        pref_resp = self.client.patch(
            reverse("conversations:conversation-preferences", kwargs={"pk": self.conv.id}),
            {"is_muted": True, "is_pinned": True, "is_archived": True},
            format="json",
        )
        assert pref_resp.status_code == 200
        assert pref_resp.data["is_muted"] is True
        assert pref_resp.data["is_pinned"] is True
        assert pref_resp.data["is_archived"] is True

        # Alice soft-deletes message
        del_resp = self.client.delete(
            reverse("messaging:message-detail", kwargs={"message_id": msg_id})
        )
        assert del_resp.status_code == 200
        assert del_resp.data["is_deleted"] is True
