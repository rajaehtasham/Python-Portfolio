"""Transactional email helpers for WeJob authentication flows."""

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail

from .tokens import email_verification_token, encode_user_uid


def send_verification_email(user):
    """Send an email verification link pointing to the React verification page."""
    uid = encode_user_uid(user)
    token = email_verification_token.make_token(user)
    verify_url = f"{settings.FRONTEND_URL}/verify-email?uid={uid}&token={token}"

    subject = "Verify your WeJob email address"
    message = (
        f"Hello {user.full_name},\n\n"
        f"Welcome to WeJob! Please verify your email address by visiting:\n"
        f"{verify_url}\n\n"
        f"If you did not create a WeJob account, you can safely ignore this email."
    )
    send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
    return verify_url


def send_password_reset_email(user):
    """Send a password reset link pointing to the React reset-password page."""
    uid = encode_user_uid(user)
    token = default_token_generator.make_token(user)
    reset_url = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"

    subject = "Reset your WeJob password"
    message = (
        f"Hello {user.full_name},\n\n"
        f"We received a request to reset your WeJob password. Choose a new password here:\n"
        f"{reset_url}\n\n"
        f"If you did not request a password reset, no changes have been made."
    )
    send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
    return reset_url
