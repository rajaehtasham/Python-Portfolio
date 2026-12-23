"""Serializers for job applications, status history, and employer review."""

import os
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from jobs.models import Job
from jobs.serializers import JobCardSerializer, SkillSerializer
from notifications.models import Notification
from notifications.services import create_and_dispatch_notification
from profiles.models import JobSeekerProfile
from profiles.serializers import EducationSerializer, WorkExperienceSerializer
from .models import Application, ApplicationStatusHistory, Interview, JobReport


def _resolve_resume_url_and_name(application, request=None):
    """Return (url, filename) using application's uploaded PDF or fallback profile resume."""
    file_field = application.resume
    if not file_field:
        profile = getattr(application.applicant, "seeker_profile", None)
        if profile and profile.resume:
            file_field = profile.resume
    if not file_field:
        return None, None
    url = request.build_absolute_uri(file_field.url) if request else file_field.url
    return url, os.path.basename(file_field.name)


class ApplicationStatusHistorySerializer(serializers.ModelSerializer):
    from_status_label = serializers.CharField(source="get_from_status_display", read_only=True)
    to_status_label = serializers.CharField(source="get_to_status_display", read_only=True)
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ApplicationStatusHistory
        fields = (
            "id",
            "from_status",
            "from_status_label",
            "to_status",
            "to_status_label",
            "changed_by_name",
            "note",
            "created_at",
        )

    def get_changed_by_name(self, obj):
        if not obj.changed_by:
            return "System"
        return obj.changed_by.full_name


class ApplicantProfileSnapshotSerializer(serializers.Serializer):
    """Candidate details shown to the reviewing Employer."""

    id = serializers.IntegerField(source="user.id", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    headline = serializers.CharField(read_only=True)
    bio = serializers.CharField(read_only=True)
    location = serializers.CharField(read_only=True)
    phone = serializers.CharField(read_only=True)
    linkedin_url = serializers.URLField(read_only=True)
    github_url = serializers.URLField(read_only=True)
    portfolio_url = serializers.URLField(read_only=True)
    skills = SkillSerializer(many=True, read_only=True)
    educations = EducationSerializer(many=True, read_only=True)
    experiences = WorkExperienceSerializer(many=True, read_only=True)
    profile_picture_url = serializers.SerializerMethodField()

    def get_profile_picture_url(self, obj):
        if not obj.profile_picture:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.profile_picture.url) if request else obj.profile_picture.url


class ApplicationCreateSerializer(serializers.ModelSerializer):
    """Serializer for Job Seekers submitting an application to an active Job."""

    job_id = serializers.PrimaryKeyRelatedField(
        queryset=Job.objects.select_related("company").all(),
        source="job",
        write_only=True,
    )
    use_profile_resume = serializers.BooleanField(write_only=True, required=False, default=True)

    class Meta:
        model = Application
        fields = ("id", "job_id", "cover_letter", "resume", "use_profile_resume", "status", "created_at")
        read_only_fields = ("id", "status", "created_at")

    def validate_job_id(self, job):
        if job.status != Job.Status.ACTIVE:
            raise serializers.ValidationError("This job is no longer accepting applications.")
        if job.application_deadline and job.application_deadline < timezone.now().date():
            raise serializers.ValidationError("The application deadline for this role has passed.")
        return job

    def validate(self, attrs):
        request = self.context["request"]
        job = attrs["job"]
        if Application.objects.filter(job=job, applicant=request.user).exists():
            raise serializers.ValidationError({"detail": "You have already applied to this job."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("use_profile_resume", True)
        user = self.context["request"].user
        with transaction.atomic():
            application = Application.objects.create(
                applicant=user,
                status=Application.Status.SUBMITTED,
                **validated_data,
            )
            ApplicationStatusHistory.objects.create(
                application=application,
                from_status="",
                to_status=Application.Status.SUBMITTED,
                changed_by=user,
                note="Application submitted.",
            )
        employer_recipient = application.job.posted_by or application.job.company.owner
        if employer_recipient:
            create_and_dispatch_notification(
                recipient=employer_recipient,
                notification_type=Notification.Type.APPLICATION_SUBMITTED,
                title=f"New application for {application.job.title}",
                message=f"{user.full_name} applied to {application.job.title}.",
                link=f"/employer/applicants?job={application.job_id}",
            )
        return application


class SeekerApplicationSerializer(serializers.ModelSerializer):
    """Application view for the Job Seeker (excludes internal employer_notes)."""

    job = JobCardSerializer(read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    resume_url = serializers.SerializerMethodField()
    resume_filename = serializers.SerializerMethodField()
    status_history = ApplicationStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = (
            "id",
            "job",
            "status",
            "status_label",
            "cover_letter",
            "resume_url",
            "resume_filename",
            "status_history",
            "created_at",
            "updated_at",
        )

    def get_resume_url(self, obj):
        url, _ = _resolve_resume_url_and_name(obj, self.context.get("request"))
        return url

    def get_resume_filename(self, obj):
        _, name = _resolve_resume_url_and_name(obj, self.context.get("request"))
        return name


class EmployerApplicationJobSummarySerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Job
        fields = ("id", "title", "slug", "location", "status", "status_label")


class EmployerApplicationSerializer(serializers.ModelSerializer):
    """Application view for Employers reviewing candidates."""

    job = EmployerApplicationJobSummarySerializer(read_only=True)
    applicant = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    resume_url = serializers.SerializerMethodField()
    resume_filename = serializers.SerializerMethodField()
    status_history = ApplicationStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = (
            "id",
            "job",
            "applicant",
            "status",
            "status_label",
            "cover_letter",
            "resume_url",
            "resume_filename",
            "employer_notes",
            "status_history",
            "created_at",
            "updated_at",
        )

    def get_applicant(self, obj):
        profile = getattr(obj.applicant, "seeker_profile", None)
        if profile is None:
            profile, _ = JobSeekerProfile.objects.get_or_create(user=obj.applicant)
        return ApplicantProfileSnapshotSerializer(profile, context=self.context).data

    def get_resume_url(self, obj):
        url, _ = _resolve_resume_url_and_name(obj, self.context.get("request"))
        return url

    def get_resume_filename(self, obj):
        _, name = _resolve_resume_url_and_name(obj, self.context.get("request"))
        return name


class EmployerApplicationUpdateSerializer(serializers.ModelSerializer):
    """Serializer for Employers updating candidate status and internal review notes."""

    EMPLOYER_ALLOWED_STATUSES = {
        Application.Status.SUBMITTED,
        Application.Status.UNDER_REVIEW,
        Application.Status.SHORTLISTED,
        Application.Status.INTERVIEW_SCHEDULED,
        Application.Status.OFFERED,
        Application.Status.REJECTED,
    }

    status_note = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Application
        fields = ("status", "employer_notes", "status_note")

    def validate_status(self, value):
        if value not in self.EMPLOYER_ALLOWED_STATUSES:
            raise serializers.ValidationError("Employers cannot set status to Withdrawn.")
        if self.instance and self.instance.status == Application.Status.WITHDRAWN and value != Application.Status.WITHDRAWN:
            raise serializers.ValidationError("Cannot modify a withdrawn application.")
        return value

    def update(self, instance, validated_data):
        status_note = validated_data.pop("status_note", "").strip()
        old_status = instance.status
        new_status = validated_data.get("status", old_status)
        user = self.context["request"].user

        with transaction.atomic():
            for attr, val in validated_data.items():
                setattr(instance, attr, val)
            instance.save()

            if new_status != old_status:
                note_text = status_note or f"Status updated to {instance.get_status_display()}."
                ApplicationStatusHistory.objects.create(
                    application=instance,
                    from_status=old_status,
                    to_status=new_status,
                    changed_by=user,
                    note=note_text,
                )
                create_and_dispatch_notification(
                    recipient=instance.applicant,
                    notification_type=Notification.Type.APPLICATION_STATUS,
                    title=f"Application update: {instance.job.title}",
                    message=f"Your application status is now {instance.get_status_display()}.",
                    link="/seeker/applications",
                )
        return instance


class InterviewSerializer(serializers.ModelSerializer):
    """Read serializer for scheduled interviews."""

    interview_type_label = serializers.CharField(source="get_interview_type_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    job_id = serializers.IntegerField(source="application.job.id", read_only=True)
    job_title = serializers.CharField(source="application.job.title", read_only=True)
    job_slug = serializers.CharField(source="application.job.slug", read_only=True)
    company_name = serializers.CharField(source="application.job.company.name", read_only=True)
    candidate_name = serializers.CharField(source="application.applicant.full_name", read_only=True)
    candidate_email = serializers.EmailField(source="application.applicant.email", read_only=True)

    class Meta:
        model = Interview
        fields = (
            "id",
            "application",
            "job_id",
            "job_title",
            "job_slug",
            "company_name",
            "candidate_name",
            "candidate_email",
            "interview_type",
            "interview_type_label",
            "scheduled_at",
            "duration_minutes",
            "meeting_link",
            "location",
            "notes",
            "status",
            "status_label",
            "created_at",
            "updated_at",
        )


class InterviewWriteSerializer(serializers.ModelSerializer):
    """Create or update an interview as an Employer."""

    application_id = serializers.PrimaryKeyRelatedField(
        queryset=Application.objects.select_related("job", "job__company", "applicant").all(),
        source="application",
        write_only=True,
        required=False,
    )

    class Meta:
        model = Interview
        fields = (
            "id",
            "application_id",
            "interview_type",
            "scheduled_at",
            "duration_minutes",
            "meeting_link",
            "location",
            "notes",
            "status",
        )

    def validate_duration_minutes(self, value):
        if value < 10 or value > 480:
            raise serializers.ValidationError("Duration must be between 10 and 480 minutes.")
        return value

    def create(self, validated_data):
        user = self.context["request"].user
        application = validated_data["application"]
        with transaction.atomic():
            interview = Interview.objects.create(scheduled_by=user, **validated_data)
            if application.status in {
                Application.Status.SUBMITTED,
                Application.Status.UNDER_REVIEW,
                Application.Status.SHORTLISTED,
            }:
                old_status = application.status
                application.status = Application.Status.INTERVIEW_SCHEDULED
                application.save(update_fields=["status", "updated_at"])
                ApplicationStatusHistory.objects.create(
                    application=application,
                    from_status=old_status,
                    to_status=Application.Status.INTERVIEW_SCHEDULED,
                    changed_by=user,
                    note=f"{interview.get_interview_type_display()} scheduled for {interview.scheduled_at.strftime('%Y-%m-%d %H:%M UTC')}.",
                )

        create_and_dispatch_notification(
            recipient=application.applicant,
            notification_type=Notification.Type.INTERVIEW_SCHEDULED,
            title=f"Interview scheduled: {application.job.title}",
            message=f"{interview.get_interview_type_display()} scheduled for {interview.scheduled_at.strftime('%b %d, %Y at %H:%M UTC')}.",
            link="/seeker/interviews",
        )
        return interview

    def update(self, instance, validated_data):
        validated_data.pop("application", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        create_and_dispatch_notification(
            recipient=instance.application.applicant,
            notification_type=Notification.Type.INTERVIEW_UPDATED,
            title=f"Interview updated: {instance.application.job.title}",
            message=f"Interview status is now {instance.get_status_display()}.",
            link="/seeker/interviews",
        )
        return instance


class JobReportCreateSerializer(serializers.ModelSerializer):
    """Serializer for users flagging a job listing for moderation."""

    job_id = serializers.PrimaryKeyRelatedField(
        queryset=Job.objects.all(),
        source="job",
        write_only=True,
    )
    reason_label = serializers.CharField(source="get_reason_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = JobReport
        fields = ("id", "job_id", "reason", "reason_label", "details", "status", "status_label", "created_at")
        read_only_fields = ("id", "status", "created_at")

    def validate(self, attrs):
        request = self.context["request"]
        if JobReport.objects.filter(job=attrs["job"], reporter=request.user).exists():
            raise serializers.ValidationError({"detail": "You have already reported this job posting."})
        return attrs

    def create(self, validated_data):
        return JobReport.objects.create(reporter=self.context["request"].user, **validated_data)
