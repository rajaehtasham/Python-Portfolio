"""Job seeker profile, education, and work experience models."""

from django.conf import settings
from django.db import models

from core.validators import validate_image_file, validate_pdf_resume


class JobSeekerProfile(models.Model):
    """Career portfolio and resume details for a Job Seeker."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="seeker_profile",
    )
    headline = models.CharField(max_length=180, blank=True)
    bio = models.TextField(blank=True)
    location = models.CharField(max_length=140, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    profile_picture = models.FileField(
        upload_to="profile_pictures/",
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    resume = models.FileField(
        upload_to="resumes/",
        blank=True,
        null=True,
        validators=[validate_pdf_resume],
    )
    resume_uploaded_at = models.DateTimeField(null=True, blank=True)
    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    portfolio_url = models.URLField(blank=True)
    skills = models.ManyToManyField("jobs.Skill", related_name="seekers", blank=True)
    open_to_work = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"Profile: {self.user.email}"


class Education(models.Model):
    """Academic qualification belonging to a Job Seeker profile."""

    profile = models.ForeignKey(
        JobSeekerProfile,
        on_delete=models.CASCADE,
        related_name="educations",
    )
    institution = models.CharField(max_length=180)
    degree = models.CharField(max_length=140)
    field_of_study = models.CharField(max_length=140, blank=True)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["-start_date"]

    def __str__(self):
        return f"{self.degree} at {self.institution}"


class WorkExperience(models.Model):
    """Employment history entry belonging to a Job Seeker profile."""

    profile = models.ForeignKey(
        JobSeekerProfile,
        on_delete=models.CASCADE,
        related_name="experiences",
    )
    company_name = models.CharField(max_length=180)
    job_title = models.CharField(max_length=160)
    location = models.CharField(max_length=140, blank=True)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["-start_date"]

    def __str__(self):
        return f"{self.job_title} at {self.company_name}"
