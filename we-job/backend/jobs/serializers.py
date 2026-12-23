from django.utils import timezone
from rest_framework import serializers

from accounts.models import User
from applications.models import Application
from companies.serializers import CompanySummarySerializer
from .models import Job, JobCategory, SavedJob, Skill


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
    is_saved = serializers.SerializerMethodField()
    has_applied = serializers.SerializerMethodField()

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
            "is_saved",
            "has_applied",
        )

    def get_is_saved(self, obj):
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return False
        saved_ids = self.context.get("saved_job_ids")
        if saved_ids is not None:
            return obj.id in saved_ids
        return SavedJob.objects.filter(user=request.user, job=obj).exists()

    def get_has_applied(self, obj):
        request = self.context.get("request")
        if (
            not request
            or not request.user
            or not request.user.is_authenticated
            or request.user.role != User.Role.JOB_SEEKER
        ):
            return False
        applied_map = self.context.get("applied_jobs_map")
        if applied_map is not None:
            return obj.id in applied_map
        return Application.objects.filter(applicant=request.user, job=obj).exists()


class JobDetailSerializer(JobCardSerializer):
    """Full job detail serializer including responsibilities, requirements, and status flags."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    my_application = serializers.SerializerMethodField()

    class Meta(JobCardSerializer.Meta):
        fields = JobCardSerializer.Meta.fields + (
            "responsibilities",
            "requirements",
            "status_label",
            "my_application",
            "created_at",
            "updated_at",
        )

    def get_my_application(self, obj):
        request = self.context.get("request")
        if (
            not request
            or not request.user
            or not request.user.is_authenticated
            or request.user.role != User.Role.JOB_SEEKER
        ):
            return None
        app = Application.objects.filter(applicant=request.user, job=obj).first()
        if not app:
            return None
        return {
            "id": app.id,
            "status": app.status,
            "status_label": app.get_status_display(),
            "created_at": app.created_at,
        }


class EmployerJobWriteSerializer(serializers.ModelSerializer):
    """Serializer used by Employers to create, update, and manage job vacancies."""

    category_id = serializers.PrimaryKeyRelatedField(
        queryset=JobCategory.objects.all(),
        source="category",
        required=False,
        allow_null=True,
    )
    skill_names = serializers.ListField(
        child=serializers.CharField(max_length=80),
        write_only=True,
        required=False,
    )
    required_skills = SkillSerializer(many=True, read_only=True)
    category = JobCategorySerializer(read_only=True)
    company = CompanySummarySerializer(read_only=True)
    employment_type_label = serializers.CharField(source="get_employment_type_display", read_only=True)
    workplace_type_label = serializers.CharField(source="get_workplace_type_display", read_only=True)
    experience_level_label = serializers.CharField(source="get_experience_level_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    applications_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Job
        fields = (
            "id",
            "title",
            "slug",
            "company",
            "category",
            "category_id",
            "description",
            "responsibilities",
            "requirements",
            "required_skills",
            "skill_names",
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
            "status_label",
            "applications_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "slug", "company", "published_at", "created_at", "updated_at")

    def validate_vacancies(self, value):
        if value < 1:
            raise serializers.ValidationError("Vacancies must be at least 1.")
        return value

    def validate(self, attrs):
        min_sal = attrs.get("min_salary", getattr(self.instance, "min_salary", None))
        max_sal = attrs.get("max_salary", getattr(self.instance, "max_salary", None))
        if min_sal is not None and max_sal is not None and max_sal < min_sal:
            raise serializers.ValidationError(
                {"max_salary": "Maximum salary must be greater than or equal to minimum salary."}
            )
        deadline = attrs.get("application_deadline")
        if deadline and deadline < timezone.now().date():
            raise serializers.ValidationError(
                {"application_deadline": "Application deadline cannot be in the past."}
            )
        return attrs

    def _sync_skills(self, job, skill_names):
        if skill_names is None:
            return
        skill_objs = []
        for raw_name in skill_names:
            cleaned = raw_name.strip()
            if cleaned:
                skill_obj = Skill.objects.filter(name__iexact=cleaned).first()
                if not skill_obj:
                    skill_obj = Skill.objects.create(name=cleaned)
                skill_objs.append(skill_obj)
        job.required_skills.set(skill_objs)

    def create(self, validated_data):
        skill_names = validated_data.pop("skill_names", [])
        job = Job.objects.create(**validated_data)
        self._sync_skills(job, skill_names)
        return job

    def update(self, instance, validated_data):
        skill_names = validated_data.pop("skill_names", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        self._sync_skills(instance, skill_names)
        return instance


class SavedJobSerializer(serializers.ModelSerializer):
    job = JobCardSerializer(read_only=True)

    class Meta:
        model = SavedJob
        fields = ("id", "job", "created_at")


class RecommendedJobSerializer(JobCardSerializer):
    """JobCardSerializer enriched with skill-matching score and matched skills."""

    match_score = serializers.IntegerField(read_only=True)
    matched_skills = serializers.ListField(child=serializers.CharField(), read_only=True)
    match_reason = serializers.CharField(read_only=True)

    class Meta(JobCardSerializer.Meta):
        fields = JobCardSerializer.Meta.fields + (
            "match_score",
            "matched_skills",
            "match_reason",
        )
