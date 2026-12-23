from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "display_name", "is_online", "last_seen", "is_staff")
    list_filter = ("is_online", "is_staff", "is_active")
    search_fields = ("username", "email", "display_name")
    ordering = ("username",)
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Wassup Profile", {"fields": ("display_name", "bio", "avatar", "is_online", "last_seen", "theme_preference")}),
    )
