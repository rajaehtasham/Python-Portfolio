import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from companies.models import Company, EmployerProfile
from jobs.models import Job, JobCategory

User = get_user_model()


def _create_employer_with_company(email, company_name):
    user = User.objects.create_user(
        email=email,
        password="Password123!",
        first_name="Hiring",
        last_name="Manager",
        role=User.Role.EMPLOYER,
    )
    company = Company.objects.create(
        owner=user,
        name=company_name,
        industry="Software",
        location="London, UK",
        is_verified=True,
    )
    EmployerProfile.objects.create(user=user, company=company)
    return user, company


@pytest.mark.django_db
def test_employer_job_crud_and_isolation():
    emp1, comp1 = _create_employer_with_company("emp1@wejob.test", "Alpha Cloud")
    emp2, _ = _create_employer_with_company("emp2@wejob.test", "Beta Labs")
    seeker = User.objects.create_user(
        email="seeker@jobs.test", password="Password123!", role=User.Role.JOB_SEEKER
    )
    category = JobCategory.objects.create(name="Engineering", icon_name="Code2")

    client = APIClient()

    # Seeker cannot manage jobs
    client.force_authenticate(user=seeker)
    assert client.get(reverse("employer-job-manage-list")).status_code == 403

    # Employer 1 creates a job
    client.force_authenticate(user=emp1)
    create_res = client.post(
        reverse("employer-job-manage-list"),
        {
            "title": "Senior Python Engineer",
            "category_id": category.id,
            "description": "Build reliable backend systems.",
            "responsibilities": "Own API design and PostgreSQL performance.",
            "requirements": "5+ years Python experience.",
            "skill_names": ["Python", "Django", "PostgreSQL"],
            "employment_type": "full_time",
            "workplace_type": "remote",
            "experience_level": "senior",
            "location": "Remote",
            "min_salary": 110000,
            "max_salary": 140000,
            "salary_currency": "USD",
            "vacancies": 2,
            "status": "active",
        },
        format="json",
    )
    assert create_res.status_code == 201
    job_id = create_res.json()["id"]
    job_slug = create_res.json()["slug"]
    assert create_res.json()["company"]["name"] == comp1.name
    assert len(create_res.json()["required_skills"]) == 3

    # Validation: max_salary < min_salary rejected
    bad_salary = client.post(
        reverse("employer-job-manage-list"),
        {
            "title": "Bad Salary Role",
            "description": "Test",
            "location": "Remote",
            "min_salary": 150000,
            "max_salary": 90000,
        },
        format="json",
    )
    assert bad_salary.status_code == 400

    # Employer 2 cannot edit or delete Employer 1's job
    client.force_authenticate(user=emp2)
    detail_manage_url = reverse("employer-job-manage-detail", kwargs={"pk": job_id})
    assert client.patch(detail_manage_url, {"title": "Hijacked"}).status_code == 404
    assert client.delete(detail_manage_url).status_code == 404

    # Public detail works for active job
    client.force_authenticate(user=None)
    pub_res = client.get(reverse("public-job-detail", kwargs={"slug": job_slug}))
    assert pub_res.status_code == 200
    assert pub_res.json()["responsibilities"] == "Own API design and PostgreSQL performance."

    # Employer 1 closes the job -> no longer visible in active public detail
    client.force_authenticate(user=emp1)
    assert client.patch(detail_manage_url, {"status": "closed"}, format="json").status_code == 200
    client.force_authenticate(user=None)
    assert client.get(reverse("public-job-detail", kwargs={"slug": job_slug})).status_code == 404


@pytest.mark.django_db
def test_job_filtering_sorting_and_saved_jobs():
    emp, company = _create_employer_with_company("hr@filter.test", "Meridian Tech")
    seeker = User.objects.create_user(
        email="saver@wejob.test", password="Password123!", role=User.Role.JOB_SEEKER
    )

    j1 = Job.objects.create(
        company=company,
        posted_by=emp,
        title="Junior React Developer",
        description="Build UI components.",
        employment_type=Job.EmploymentType.FULL_TIME,
        workplace_type=Job.WorkplaceType.REMOTE,
        experience_level=Job.ExperienceLevel.JUNIOR,
        location="Remote",
        min_salary=55000,
        max_salary=70000,
        status=Job.Status.ACTIVE,
    )
    j2 = Job.objects.create(
        company=company,
        posted_by=emp,
        title="Lead Platform Architect",
        description="Lead cloud architecture.",
        employment_type=Job.EmploymentType.FULL_TIME,
        workplace_type=Job.WorkplaceType.HYBRID,
        experience_level=Job.ExperienceLevel.LEAD,
        location="Toronto, Canada",
        min_salary=145000,
        max_salary=180000,
        status=Job.Status.ACTIVE,
    )

    client = APIClient()

    # Filter by min_salary >= 100000 and ordering -min_salary
    res = client.get(reverse("public-job-list"), {"min_salary": 100000, "ordering": "-min_salary"})
    assert res.status_code == 200
    results = res.json()["results"]
    assert len(results) == 1
    assert results[0]["id"] == j2.id

    # Filter by experience_level
    junior_res = client.get(reverse("public-job-list"), {"experience_level": "junior"})
    assert junior_res.status_code == 200
    assert junior_res.json()["results"][0]["id"] == j1.id

    # Saved jobs toggle requires Job Seeker
    client.force_authenticate(user=emp)
    assert client.post(reverse("saved-job-toggle"), {"job_id": j1.id}, format="json").status_code == 403

    client.force_authenticate(user=seeker)
    t1 = client.post(reverse("saved-job-toggle"), {"job_id": j1.id}, format="json")
    assert t1.status_code == 201 and t1.json()["saved"] is True

    # Verify is_saved=True on detail & saved list
    assert client.get(reverse("public-job-detail", kwargs={"slug": j1.slug})).json()["is_saved"] is True
    assert client.get(reverse("saved-job-list")).json()["count"] == 1

    # Toggle again removes it
    t2 = client.post(reverse("saved-job-toggle"), {"job_id": j1.id}, format="json")
    assert t2.status_code == 200 and t2.json()["saved"] is False
    assert client.get(reverse("saved-job-list")).json()["count"] == 0
