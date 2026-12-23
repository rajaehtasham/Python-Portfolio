from django.contrib import admin

from .models import Job, JobCategory, SavedJob, Skill


@admin.register(JobCategory)
class JobCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "icon_name")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "company",
        "employment_type",
        "workplace_type",
        "experience_level",
        "status",
        "is_featured",
        "published_at",
    )
    list_filter = ("status", "employment_type", "workplace_type", "experience_level", "is_featured")
    search_fields = ("title", "company__name", "location")
    filter_horizontal = ("required_skills",)


@admin.register(SavedJob)
class SavedJobAdmin(admin.ModelAdmin):
    list_display = ("user", "job", "created_at")
