from django.contrib import admin

from .models import Conversation, ConversationParticipant


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ("id", "type", "name", "created_by", "last_message_at", "created_at")
    list_filter = ("type",)
    search_fields = ("name",)


@admin.register(ConversationParticipant)
class ConversationParticipantAdmin(admin.ModelAdmin):
    list_display = ("conversation", "user", "role", "is_pinned", "is_muted", "is_archived")
    list_filter = ("role", "is_muted", "is_archived", "is_pinned")
