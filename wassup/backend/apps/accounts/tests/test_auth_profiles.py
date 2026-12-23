from io import BytesIO

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

User = get_user_model()


def _create_image_file(name="avatar.png", fmt="PNG"):
    buf = BytesIO()
    img = Image.new("RGB", (64, 64), color=(67, 97, 238))
    img.save(buf, format=fmt)
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type=f"image/{fmt.lower()}")


@pytest.mark.django_db
class TestAuthAndProfiles:
    def setup_method(self):
        self.client = APIClient()

    def test_register_login_refresh_and_logout(self):
        reg_resp = self.client.post(
            reverse("accounts:register"),
            {
                "email": "sara@wassup.app",
                "username": "sara_ux",
                "display_name": "Sara Khan",
                "password": "StrongPassword99!",
                "confirm_password": "StrongPassword99!",
            },
            format="json",
        )
        assert reg_resp.status_code == 201
        assert "access" in reg_resp.data["tokens"]
        assert reg_resp.data["user"]["is_online"] is True

        # Login with username or email
        login_resp = self.client.post(
            reverse("accounts:login"),
            {"identifier": "sara_ux", "password": "StrongPassword99!"},
            format="json",
        )
        assert login_resp.status_code == 200
        access = login_resp.data["tokens"]["access"]
        refresh = login_resp.data["tokens"]["refresh"]

        # Refresh token
        refresh_resp = self.client.post(
            reverse("accounts:token-refresh"),
            {"refresh": refresh},
            format="json",
        )
        assert refresh_resp.status_code == 200
        new_refresh = refresh_resp.data["refresh"]

        # Protected /me/ endpoint
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        me_resp = self.client.get(reverse("accounts:me"))
        assert me_resp.status_code == 200
        assert me_resp.data["email"] == "sara@wassup.app"

        # Logout blacklists refresh token and marks offline
        logout_resp = self.client.post(
            reverse("accounts:logout"),
            {"refresh": new_refresh},
            format="json",
        )
        assert logout_resp.status_code == 200

        user = User.objects.get(email="sara@wassup.app")
        assert user.is_online is False
        assert user.last_seen is not None

        # Re-using blacklisted refresh token fails
        reuse_resp = self.client.post(
            reverse("accounts:token-refresh"),
            {"refresh": new_refresh},
            format="json",
        )
        assert reuse_resp.status_code == 401

    def test_protected_endpoint_requires_auth(self):
        resp = self.client.get(reverse("accounts:me"))
        assert resp.status_code == 401

    def test_profile_update_and_avatar_upload_validation(self):
        user = User.objects.create_user(
            email="hamza@wassup.app",
            username="hamza_py",
            password="StrongPassword99!",
        )
        self.client.force_authenticate(user=user)

        avatar = _create_image_file()
        resp = self.client.patch(
            reverse("accounts:me"),
            {"display_name": "Hamza Tariq", "bio": "Backend Architect", "avatar": avatar},
            format="multipart",
        )
        assert resp.status_code == 200
        assert resp.data["display_name"] == "Hamza Tariq"
        assert resp.data["avatar_url"] is not None

        # Reject invalid image file
        bad_file = SimpleUploadedFile("malware.txt", b"not-an-image", content_type="text/plain")
        bad_resp = self.client.patch(
            reverse("accounts:me"),
            {"avatar": bad_file},
            format="multipart",
        )
        assert bad_resp.status_code == 400

    def test_user_search_and_block_filtering(self):
        me = User.objects.create_user(email="me@wassup.app", username="me_user", password="StrongPassword99!")
        alice = User.objects.create_user(email="alice@wassup.app", username="alice_dev", display_name="Alice", password="StrongPassword99!")
        bob = User.objects.create_user(email="bob@wassup.app", username="bob_ops", display_name="Bob", password="StrongPassword99!")

        self.client.force_authenticate(user=me)

        # Block Bob
        block_resp = self.client.post(
            reverse("contacts:block-list-create"),
            {"user_id": str(bob.id)},
            format="json",
        )
        assert block_resp.status_code == 201

        # Search should show Alice, exclude me and blocked Bob
        search_resp = self.client.get(reverse("accounts:user-search"))
        assert search_resp.status_code == 200
        usernames = [u["username"] for u in search_resp.data["results"]]
        assert "alice_dev" in usernames
        assert "bob_ops" not in usernames
        assert "me_user" not in usernames

        # Unblock Bob
        unblock_resp = self.client.delete(
            reverse("contacts:unblock-user", kwargs={"user_id": bob.id})
        )
        assert unblock_resp.status_code == 204
        assert alice.username == "alice_dev"
