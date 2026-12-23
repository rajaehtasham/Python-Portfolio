"""Django-filter definitions for searching and filtering jobs."""

import django_filters
from django.db.models import Q

from .models import Job


class JobFilter(django_filters.FilterSet):
    q = django_filters.CharFilter(method="filter_keyword")
    category = django_filters.CharFilter(field_name="category__slug")
    company = django_filters.CharFilter(field_name="company__slug")
    location = django_filters.CharFilter(field_name="location", lookup_expr="icontains")
    min_salary = django_filters.NumberFilter(field_name="max_salary", lookup_expr="gte")
    max_salary = django_filters.NumberFilter(field_name="min_salary", lookup_expr="lte")

    class Meta:
        model = Job
        fields = (
            "q",
            "category",
            "company",
            "location",
            "workplace_type",
            "employment_type",
            "experience_level",
            "min_salary",
            "max_salary",
        )

    def filter_keyword(self, queryset, name, value):
        term = value.strip()
        if not term:
            return queryset
        return queryset.filter(
            Q(title__icontains=term)
            | Q(company__name__icontains=term)
            | Q(required_skills__name__icontains=term)
            | Q(location__icontains=term)
            | Q(description__icontains=term)
        ).distinct()
