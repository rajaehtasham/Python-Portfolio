"""Company models for WeJob employers and public company discovery."""

from django.conf import settings
from django.db import models
from django.utils.text import slugify

from core.validators import validate_image_file


class Company(models.Model):
    """Represents an organization hiring on WeJob."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="owned_companies",
    )
    name = models.CharField(max_length=160, unique=True)
    slug = models.SlugField(max_length=180, unique=True, blank=True)
    tagline = models.CharField(max_length=220, blank=True)
    description = models.TextField(blank=True)
    industry = models.CharField(max_length=120, db_index=True)
    company_size = models.CharField(max_length=60, blank=True)
    website = models.URLField(blank=True)
    location = models.CharField(max_length=140, db_index=True)
    logo = models.FileField(
        upload_to="company_logos/",
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    is_verified = models.BooleanField(default=False, db_index=True)
    is_featured = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_featured", "name"]
        verbose_name_plural = "Companies"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class EmployerProfile(models.Model):
    """Links an Employer user account to their hiring company and contact title."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="employer_profile",
    )
    company = models.ForeignKey(
        Company,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="employers",
    )
    job_title = models.CharField(max_length=140, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Employer: {self.user.email}"
