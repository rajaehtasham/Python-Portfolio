"""Job application and status history models."""

from django.conf import settings
from django.db import models

from core.validators import validate_pdf_resume


class Application(models.Model):
    """Represents a Job Seeker's application to a specific Job vacancy."""

    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        UNDER_REVIEW = "under_review", "Under Review"
        SHORTLISTED = "shortlisted", "Shortlisted"
        INTERVIEW_SCHEDULED = "interview_scheduled", "Interview Scheduled"
        OFFERED = "offered", "Offered"
        REJECTED = "rejected", "Rejected"
        WITHDRAWN = "withdrawn", "Withdrawn"

    job = models.ForeignKey(
        "jobs.Job",
        on_delete=models.CASCADE,
        related_name="applications",
    )
    applicant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="applications",
    )
    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.SUBMITTED,
        db_index=True,
    )
    cover_letter = models.TextField(blank=True)
    resume = models.FileField(
        upload_to="application_resumes/",
        blank=True,
        null=True,
        validators=[validate_pdf_resume],
    )
    employer_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["job", "applicant"],
                name="unique_job_application",
            )
        ]

    def __str__(self):
        return f"{self.applicant.email} -> {self.job.title} ({self.status})"


class ApplicationStatusHistory(models.Model):
    """Audit trail recording every status transition on an Application."""

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="status_history",
    )
    from_status = models.CharField(
        max_length=30,
        choices=Application.Status.choices,
        blank=True,
    )
    to_status = models.CharField(
        max_length=30,
        choices=Application.Status.choices,
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="application_status_changes",
    )
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name_plural = "Application Status Histories"

    def __str__(self):
        return f"{self.application_id}: {self.from_status or 'new'} -> {self.to_status}"


class Interview(models.Model):
    """Scheduled interview tied to a Job Application."""

    class InterviewType(models.TextChoices):
        VIDEO = "video", "Video Call"
        PHONE = "phone", "Phone Screen"
        ON_SITE = "on_site", "On-site"
        TECHNICAL = "technical", "Technical Assessment"

    class Status(models.TextChoices):
        SCHEDULED = "scheduled", "Scheduled"
        RESCHEDULED = "rescheduled", "Rescheduled"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name="interviews",
    )
    scheduled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="scheduled_interviews",
    )
    interview_type = models.CharField(
        max_length=20,
        choices=InterviewType.choices,
        default=InterviewType.VIDEO,
    )
    scheduled_at = models.DateTimeField(db_index=True)
    duration_minutes = models.PositiveIntegerField(default=45)
    meeting_link = models.URLField(blank=True)
    location = models.CharField(max_length=180, blank=True)
    notes = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SCHEDULED,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["scheduled_at"]

    def __str__(self):
        return f"Interview ({self.interview_type}) for App #{self.application_id}"


class JobReport(models.Model):
    """User-submitted moderation report flagging a suspicious or policy-violating job."""

    class Reason(models.TextChoices):
        SPAM = "spam", "Spam or Misleading"
        SCAM = "scam", "Scam or Fraudulent"
        INAPPROPRIATE = "inappropriate", "Inappropriate Content"
        EXPIRED = "expired", "Expired or Filled"
        DUPLICATE = "duplicate", "Duplicate Listing"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending Review"
        REVIEWED = "reviewed", "Under Review"
        RESOLVED = "resolved", "Resolved"
        DISMISSED = "dismissed", "Dismissed"

    job = models.ForeignKey(
        "jobs.Job",
        on_delete=models.CASCADE,
        related_name="reports",
    )
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="job_reports",
    )
    reason = models.CharField(max_length=30, choices=Reason.choices, default=Reason.SPAM)
    details = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_reports",
    )
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["job", "reporter"], name="unique_user_job_report")
        ]

    def __str__(self):
        return f"Report #{self.id} on {self.job.title} ({self.status})"
