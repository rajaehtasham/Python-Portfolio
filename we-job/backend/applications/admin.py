"""Django admin configuration for job applications and status history."""

from django.contrib import admin

from .models import Application, ApplicationStatusHistory, Interview, JobReport


class ApplicationStatusHistoryInline(admin.TabularInline):
    model = ApplicationStatusHistory
    extra = 0
    readonly_fields = ("from_status", "to_status", "changed_by", "note", "created_at")


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("id", "applicant", "job", "status", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("applicant__email", "applicant__first_name", "applicant__last_name", "job__title")
    raw_id_fields = ("job", "applicant")
    inlines = [ApplicationStatusHistoryInline]


@admin.register(ApplicationStatusHistory)
class ApplicationStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("id", "application", "from_status", "to_status", "changed_by", "created_at")
    list_filter = ("to_status", "created_at")


@admin.register(Interview)
class InterviewAdmin(admin.ModelAdmin):
    list_display = ("id", "application", "interview_type", "scheduled_at", "status")
    list_filter = ("interview_type", "status", "scheduled_at")


@admin.register(JobReport)
class JobReportAdmin(admin.ModelAdmin):
    list_display = ("id", "job", "reporter", "reason", "status", "created_at")
    list_filter = ("reason", "status", "created_at")
    search_fields = ("job__title", "reporter__email", "details")
