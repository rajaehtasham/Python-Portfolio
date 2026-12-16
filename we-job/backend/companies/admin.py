from django.contrib import admin

from .models import Company


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("name", "industry", "location", "is_verified", "is_featured", "created_at")
    list_filter = ("is_verified", "is_featured", "industry")
    search_fields = ("name", "industry", "location")
    prepopulated_fields = {"slug": ("name",)}
