from rest_framework import serializers

from companies.serializers import CompanySummarySerializer
from .models import Job, JobCategory, Skill


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ("id", "name", "slug")


class JobCategorySerializer(serializers.ModelSerializer):
    jobs_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = JobCategory
        fields = ("id", "name", "slug", "icon_name", "description", "jobs_count")


class JobCardSerializer(serializers.ModelSerializer):
    """Public job serializer used on Landing Page and Browse Jobs."""

    company = CompanySummarySerializer(read_only=True)
    category = JobCategorySerializer(read_only=True)
    required_skills = SkillSerializer(many=True, read_only=True)
    employment_type_label = serializers.CharField(source="get_employment_type_display", read_only=True)
    workplace_type_label = serializers.CharField(source="get_workplace_type_display", read_only=True)
    experience_level_label = serializers.CharField(source="get_experience_level_display", read_only=True)

    class Meta:
        model = Job
        fields = (
            "id",
            "title",
            "slug",
            "company",
            "category",
            "required_skills",
            "employment_type",
            "employment_type_label",
            "workplace_type",
            "workplace_type_label",
            "experience_level",
            "experience_level_label",
            "location",
            "min_salary",
            "max_salary",
            "salary_currency",
            "vacancies",
            "application_deadline",
            "published_at",
            "status",
            "is_featured",
            "description",
        )
