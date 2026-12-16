import re
from types import SimpleNamespace
import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from django.urls import reverse
from rest_framework.test import APIClient, APIRequestFactory

from core.permissions import IsAdminRole, IsEmployer, IsJobSeeker, IsOwnerOrAdmin

User = get_user_model()


def _extract_uid_and_token(email_body):
    match = re.search(r"uid=([^&\s]+)&token=([^\s]+)", email_body)
    assert match, f"Expected uid and token in email body, got: {email_body}"
    return match.group(1), match.group(2)


@pytest.mark.django_db
def test_register_job_seeker_and_prevent_admin_self_registration():
    client = APIClient()
    register_url = reverse("auth-register")

    # Self-registering as admin must be rejected
    bad_res = client.post(
        register_url,
        {
            "email": "attacker@example.com",
            "first_name": "Bad",
            "last_name": "Actor",
            "role": "admin",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        },
        format="json",
    )
    assert bad_res.status_code == 400

    # Valid job seeker registration
    res = client.post(
        register_url,
        {
            "email": "Sara.Ali@Example.com",
            "first_name": "Sara",
            "last_name": "Ali",
            "role": "job_seeker",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        },
        format="json",
    )
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["email"] == "sara.ali@example.com"
    assert data["user"]["role"] == "job_seeker"
    assert data["user"]["is_email_verified"] is False
    assert "access" in data and "refresh" in data
    assert len(mail.outbox) == 1

    # Duplicate email rejected
    dup_res = client.post(
        register_url,
        {
            "email": "sara.ali@example.com",
            "first_name": "Sara",
            "last_name": "Ali",
            "role": "employer",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
        },
        format="json",
    )
    assert dup_res.status_code == 400


@pytest.mark.django_db
def test_login_me_refresh_and_logout_blacklist():
    user = User.objects.create_user(
        email="employer@wejob.test",
        password="EmployerPass123!",
        first_name="Omar",
        last_name="Hassan",
        role=User.Role.EMPLOYER,
    )
    client = APIClient()

    # Unauthenticated /me fails
    assert client.get(reverse("auth-me")).status_code == 401

    # Wrong password rejected
    bad_login = client.post(
        reverse("auth-login"),
        {"email": "employer@wejob.test", "password": "WrongPassword!"},
        format="json",
    )
    assert bad_login.status_code == 400

    # Valid login
    login_res = client.post(
        reverse("auth-login"),
        {"email": "employer@wejob.test", "password": "EmployerPass123!"},
        format="json",
    )
    assert login_res.status_code == 200
    tokens = login_res.json()
    assert tokens["user"]["role"] == "employer"

    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    me_res = client.get(reverse("auth-me"))
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "employer@wejob.test"

    # Attempt to escalate role via PATCH /me must be ignored (read-only field)
    patch_res = client.patch(
        reverse("auth-me"),
        {"first_name": "OmarUpdated", "role": "admin", "is_email_verified": True},
        format="json",
    )
    assert patch_res.status_code == 200
    user.refresh_from_db()
    assert user.first_name == "OmarUpdated"
    assert user.role == User.Role.EMPLOYER
    assert user.is_email_verified is False

    # Logout blacklists refresh token
    logout_res = client.post(
        reverse("auth-logout"),
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert logout_res.status_code == 200

    # Blacklisted refresh token cannot be reused
    refresh_res = client.post(
        reverse("auth-token-refresh"),
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_res.status_code == 401


@pytest.mark.django_db
def test_email_verification_and_password_reset_flows():
    client = APIClient()
    client.post(
        reverse("auth-register"),
        {
            "email": "dev@wejob.test",
            "first_name": "Tariq",
            "last_name": "Noor",
            "role": "job_seeker",
            "password": "InitialPassword123!",
            "password_confirm": "InitialPassword123!",
        },
        format="json",
    )
    uid, token = _extract_uid_and_token(mail.outbox[0].body)

    # Verify email succeeds once
    verify_res = client.post(
        reverse("auth-verify-email"),
        {"uid": uid, "token": token},
        format="json",
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["user"]["is_email_verified"] is True

    # Single-use token fails on reuse
    reuse_res = client.post(
        reverse("auth-verify-email"),
        {"uid": uid, "token": token},
        format="json",
    )
    assert reuse_res.status_code == 400

    # Password reset request (unknown email still returns 200)
    unknown_reset = client.post(
        reverse("auth-password-reset"),
        {"email": "nobody@wejob.test"},
        format="json",
    )
    assert unknown_reset.status_code == 200
    assert len(mail.outbox) == 1

    # Known email triggers reset email
    known_reset = client.post(
        reverse("auth-password-reset"),
        {"email": "dev@wejob.test"},
        format="json",
    )
    assert known_reset.status_code == 200
    assert len(mail.outbox) == 2

    reset_uid, reset_token = _extract_uid_and_token(mail.outbox[1].body)
    confirm_res = client.post(
        reverse("auth-password-reset-confirm"),
        {
            "uid": reset_uid,
            "token": reset_token,
            "new_password": "BrandNewPassword456!",
            "new_password_confirm": "BrandNewPassword456!",
        },
        format="json",
    )
    assert confirm_res.status_code == 200

    # Old password fails, new password succeeds
    assert (
        client.post(
            reverse("auth-login"),
            {"email": "dev@wejob.test", "password": "InitialPassword123!"},
            format="json",
        ).status_code
        == 400
    )
    assert (
        client.post(
            reverse("auth-login"),
            {"email": "dev@wejob.test", "password": "BrandNewPassword456!"},
            format="json",
        ).status_code
        == 200
    )


@pytest.mark.django_db
def test_role_based_permission_classes():
    factory = APIRequestFactory()
    seeker = User.objects.create_user(
        email="seeker@perm.test", password="Pass12345!", role=User.Role.JOB_SEEKER
    )
    employer = User.objects.create_user(
        email="employer@perm.test", password="Pass12345!", role=User.Role.EMPLOYER
    )
    admin = User.objects.create_superuser(
        email="admin@perm.test", password="Pass12345!", first_name="Root", last_name="Admin"
    )

    def _req(user):
        req = factory.get("/")
        req.user = user
        return req

    assert IsJobSeeker().has_permission(_req(seeker), None) is True
    assert IsJobSeeker().has_permission(_req(employer), None) is False

    assert IsEmployer().has_permission(_req(employer), None) is True
    assert IsEmployer().has_permission(_req(seeker), None) is False

    assert IsAdminRole().has_permission(_req(admin), None) is True
    assert IsAdminRole().has_permission(_req(employer), None) is False

    owned_obj = SimpleNamespace(user=seeker)
    assert IsOwnerOrAdmin().has_object_permission(_req(seeker), None, owned_obj) is True
    assert IsOwnerOrAdmin().has_object_permission(_req(employer), None, owned_obj) is False
    assert IsOwnerOrAdmin().has_object_permission(_req(admin), None, owned_obj) is True
