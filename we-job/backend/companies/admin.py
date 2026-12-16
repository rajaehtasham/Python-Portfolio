from django.contrib import admin

from .models import Company, EmployerProfile


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("name", "industry", "location", "is_verified", "is_featured", "created_at")
    list_filter = ("is_verified", "is_featured", "industry")
    search_fields = ("name", "industry", "location")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(EmployerProfile)
class EmployerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "company", "job_title", "updated_at")
    search_fields = ("user__email", "company__name", "job_title")
