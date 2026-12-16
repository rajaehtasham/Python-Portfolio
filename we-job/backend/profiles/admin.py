from django.contrib import admin

from .models import Education, JobSeekerProfile, WorkExperience


@admin.register(JobSeekerProfile)
class JobSeekerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "headline", "location", "open_to_work", "updated_at")
    search_fields = ("user__email", "headline", "location")
    filter_horizontal = ("skills",)


@admin.register(Education)
class EducationAdmin(admin.ModelAdmin):
    list_display = ("degree", "institution", "profile", "start_date", "is_current")


@admin.register(WorkExperience)
class WorkExperienceAdmin(admin.ModelAdmin):
    list_display = ("job_title", "company_name", "profile", "start_date", "is_current")
