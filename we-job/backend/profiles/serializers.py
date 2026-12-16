"""Serializers for Job Seeker profile, education, experience, and skills."""

import json
import os
from django.utils import timezone
from rest_framework import serializers

from jobs.models import Skill
from jobs.serializers import SkillSerializer
from .models import Education, JobSeekerProfile, WorkExperience


class EducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Education
        fields = (
            "id",
            "institution",
            "degree",
            "field_of_study",
            "start_date",
            "end_date",
            "is_current",
            "description",
        )

    def validate(self, attrs):
        is_current = attrs.get("is_current", getattr(self.instance, "is_current", False))
        start_date = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end_date = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if is_current:
            attrs["end_date"] = None
        elif start_date and end_date and end_date < start_date:
            raise serializers.ValidationError({"end_date": "End date cannot precede start date."})
        return attrs


class WorkExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkExperience
        fields = (
            "id",
            "company_name",
            "job_title",
            "location",
            "start_date",
            "end_date",
            "is_current",
            "description",
        )

    def validate(self, attrs):
        is_current = attrs.get("is_current", getattr(self.instance, "is_current", False))
        start_date = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end_date = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if is_current:
            attrs["end_date"] = None
        elif start_date and end_date and end_date < start_date:
            raise serializers.ValidationError({"end_date": "End date cannot precede start date."})
        return attrs


class SkillNamesField(serializers.ListField):
    """Accepts either a JSON list, a single JSON-encoded string, or comma-separated skills."""

    child = serializers.CharField(max_length=80)

    def to_internal_value(self, data):
        if isinstance(data, list) and len(data) == 1 and isinstance(data[0], str):
            data = self._parse_string_value(data[0])
        elif isinstance(data, str):
            data = self._parse_string_value(data)
        return super().to_internal_value(data)

    @staticmethod
    def _parse_string_value(raw_value):
        raw = raw_value.strip()
        if not raw:
            return []
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(s) for s in parsed]
            except json.JSONDecodeError:
                pass
        if "," in raw:
            return [s.strip() for s in raw.split(",") if s.strip()]
        return [raw]


class JobSeekerProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", required=False, max_length=100)
    last_name = serializers.CharField(source="user.last_name", required=False, max_length=100)
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    skills = SkillSerializer(many=True, read_only=True)
    skill_names = SkillNamesField(write_only=True, required=False)
    educations = EducationSerializer(many=True, read_only=True)
    experiences = WorkExperienceSerializer(many=True, read_only=True)
    profile_picture_url = serializers.SerializerMethodField()
    resume_url = serializers.SerializerMethodField()
    resume_filename = serializers.SerializerMethodField()

    class Meta:
        model = JobSeekerProfile
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "headline",
            "bio",
            "location",
            "phone",
            "profile_picture",
            "profile_picture_url",
            "resume",
            "resume_url",
            "resume_filename",
            "resume_uploaded_at",
            "linkedin_url",
            "github_url",
            "portfolio_url",
            "skills",
            "skill_names",
            "educations",
            "experiences",
            "open_to_work",
            "updated_at",
        )
        extra_kwargs = {
            "profile_picture": {"write_only": True, "required": False, "allow_null": True},
            "resume": {"write_only": True, "required": False, "allow_null": True},
            "resume_uploaded_at": {"read_only": True},
            "updated_at": {"read_only": True},
        }

    def get_profile_picture_url(self, obj):
        if not obj.profile_picture:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.profile_picture.url) if request else obj.profile_picture.url

    def get_resume_url(self, obj):
        if not obj.resume:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.resume.url) if request else obj.resume.url

    def get_resume_filename(self, obj):
        if not obj.resume:
            return None
        return os.path.basename(obj.resume.name)

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})
        skill_names = validated_data.pop("skill_names", None)

        if user_data:
            user = instance.user
            for attr, val in user_data.items():
                setattr(user, attr, val.strip())
            user.save(update_fields=[*user_data.keys(), "updated_at"])

        if "resume" in validated_data and validated_data["resume"]:
            validated_data["resume_uploaded_at"] = timezone.now()

        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if skill_names is not None:
            skill_objs = []
            for raw_name in skill_names:
                cleaned = raw_name.strip()
                if cleaned:
                    skill_obj = Skill.objects.filter(name__iexact=cleaned).first()
                    if not skill_obj:
                        skill_obj = Skill.objects.create(name=cleaned)
                    skill_objs.append(skill_obj)
            instance.skills.set(skill_objs)

        return instance
