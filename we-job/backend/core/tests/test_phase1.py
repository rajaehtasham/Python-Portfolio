import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

from companies.models import Company
from jobs.models import Job, JobCategory, Skill

User = get_user_model()


@pytest.mark.django_db
def test_custom_user_creation_and_roles():
    seeker = User.objects.create_user(
        email="Amina.Khan@Example.com",
        password="StrongPassword123!",
        first_name="Amina",
        last_name="Khan",
        role=User.Role.JOB_SEEKER,
    )
    assert seeker.email == "amina.khan@example.com"
    assert seeker.role == "job_seeker"
    assert seeker.check_password("StrongPassword123!")
    assert not seeker.is_staff

    admin = User.objects.create_superuser(
        email="admin@wejob.test",
        password="AdminPassword123!",
        first_name="Platform",
        last_name="Admin",
    )
    assert admin.is_superuser
    assert admin.is_staff
    assert admin.role == User.Role.ADMIN


@pytest.mark.django_db
def test_health_endpoint(client):
    response = client.get(reverse("api-health"))
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "wejob-api"


@pytest.mark.django_db
def test_landing_endpoint_and_job_search(client):
    category = JobCategory.objects.create(name="Software Engineering", icon_name="Code2")
    company = Company.objects.create(
        name="Northstar Cloud",
        industry="Cloud Infrastructure",
        location="London, UK",
        is_verified=True,
        is_featured=True,
    )
    django_skill = Skill.objects.create(name="Django")
    react_skill = Skill.objects.create(name="React")

    job1 = Job.objects.create(
        company=company,
        category=category,
        title="Backend Django Engineer",
        description="Build scalable APIs.",
        employment_type=Job.EmploymentType.FULL_TIME,
        workplace_type=Job.WorkplaceType.REMOTE,
        experience_level=Job.ExperienceLevel.SENIOR,
        location="Remote",
        min_salary=110000,
        max_salary=140000,
        status=Job.Status.ACTIVE,
        is_featured=True,
    )
    job1.required_skills.add(django_skill)

    job2 = Job.objects.create(
        company=company,
        category=category,
        title="Frontend React Developer",
        description="Build responsive UI.",
        employment_type=Job.EmploymentType.FULL_TIME,
        workplace_type=Job.WorkplaceType.HYBRID,
        experience_level=Job.ExperienceLevel.MID,
        location="London, UK",
        status=Job.Status.ACTIVE,
        is_featured=False,
    )
    job2.required_skills.add(react_skill)

    # Landing summary
    landing_res = client.get(reverse("api-public-landing"))
    assert landing_res.status_code == 200
    landing_data = landing_res.json()
    assert landing_data["stats"]["active_jobs_count"] == 2
    assert landing_data["stats"]["companies_count"] == 1
    assert len(landing_data["featured_jobs"]) == 2
    assert landing_data["featured_companies"][0]["open_jobs_count"] == 2

    # Job search by keyword + workplace filter
    search_res = client.get(reverse("public-job-list"), {"q": "Django", "workplace_type": "remote"})
    assert search_res.status_code == 200
    results = search_res.json()["results"]
    assert len(results) == 1
    assert results[0]["title"] == "Backend Django Engineer"

    # Companies endpoint
    companies_res = client.get(reverse("public-company-list"))
    assert companies_res.status_code == 200
    assert companies_res.json()["results"][0]["name"] == "Northstar Cloud"
