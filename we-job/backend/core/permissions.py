"""Role-based DRF permission classes for WeJob."""

from rest_framework import permissions

from accounts.models import User


class IsJobSeeker(permissions.BasePermission):
    """Allow access only to authenticated users with the Job Seeker role."""

    message = "Only job seeker accounts can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.JOB_SEEKER
        )


class IsEmployer(permissions.BasePermission):
    """Allow access only to authenticated users with the Employer role."""

    message = "Only employer accounts can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.EMPLOYER
        )


class IsAdminRole(permissions.BasePermission):
    """Allow access only to platform administrators."""

    message = "Administrator privileges are required."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role == User.Role.ADMIN or request.user.is_superuser)
        )


class IsOwnerOrAdmin(permissions.BasePermission):
    """Allow object access to its owner or a platform administrator."""

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.role == User.Role.ADMIN or request.user.is_superuser:
            return True
        owner = getattr(obj, "user", None) or getattr(obj, "owner", None)
        return owner == request.user
