from django.utils.text import slugify
from rest_framework import serializers

from .models import Company, EmployerProfile


class CompanySummarySerializer(serializers.ModelSerializer):
    """Lightweight serializer for company cards and nested job listings."""

    open_jobs_count = serializers.IntegerField(read_only=True, default=0)
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = (
            "id",
            "name",
            "slug",
            "tagline",
            "industry",
            "company_size",
            "website",
            "location",
            "logo_url",
            "is_verified",
            "is_featured",
            "open_jobs_count",
        )

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.logo.url) if request else obj.logo.url


class CompanyDetailSerializer(CompanySummarySerializer):
    """Full company profile serializer including description and active jobs."""

    active_jobs = serializers.SerializerMethodField()

    class Meta(CompanySummarySerializer.Meta):
        fields = CompanySummarySerializer.Meta.fields + (
            "description",
            "created_at",
            "active_jobs",
        )

    def get_active_jobs(self, obj):
        from jobs.models import Job
        from jobs.serializers import JobCardSerializer

        active = (
            obj.jobs.filter(status=Job.Status.ACTIVE)
            .select_related("company", "category")
            .prefetch_related("required_skills")
        )
        return JobCardSerializer(active, many=True, context=self.context).data


class CompanyWriteSerializer(serializers.ModelSerializer):
    """Used by employers to create or update their company profile and logo."""

    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = (
            "id",
            "name",
            "slug",
            "tagline",
            "description",
            "industry",
            "company_size",
            "website",
            "location",
            "logo",
            "logo_url",
            "is_verified",
            "updated_at",
        )
        read_only_fields = ("id", "slug", "is_verified", "updated_at")
        extra_kwargs = {
            "logo": {"write_only": True, "required": False, "allow_null": True},
        }

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.logo.url) if request else obj.logo.url

    def validate_name(self, value):
        cleaned = value.strip()
        qs = Company.objects.filter(name__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A company with this name already exists.")
        return cleaned

    def update(self, instance, validated_data):
        if "name" in validated_data and validated_data["name"] != instance.name:
            base_slug = slugify(validated_data["name"])[:160]
            candidate = base_slug
            counter = 1
            while Company.objects.filter(slug=candidate).exclude(pk=instance.pk).exists():
                candidate = f"{base_slug}-{counter}"
                counter += 1
            instance.slug = candidate
        return super().update(instance, validated_data)


class EmployerProfileSerializer(serializers.ModelSerializer):
    company = CompanyWriteSerializer(read_only=True)

    class Meta:
        model = EmployerProfile
        fields = ("id", "job_title", "phone", "company", "updated_at")
