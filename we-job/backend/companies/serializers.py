from rest_framework import serializers

from .models import Company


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
