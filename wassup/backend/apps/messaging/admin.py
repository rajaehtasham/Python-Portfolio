from django.contrib import admin

from .models import Message, MessageReaction, MessageReceipt


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "conversation", "sender", "is_edited", "is_deleted", "created_at")
    list_filter = ("is_edited", "is_deleted")


admin.site.register(MessageReaction)
admin.site.register(MessageReceipt)
