import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from applications.models import Application, JobReport
from companies.models import Company, EmployerProfile
from jobs.models import Job, JobCategory, Skill
from profiles.models import JobSeekerProfile

User = get_user_model()


@pytest.mark.django_db
def test_skill_matching_job_recommendations_ranking():
    emp = User.objects.create_user(
        email="rec_emp@wejob.test", password="Password123!", role=User.Role.EMPLOYER
    )
    company = Company.objects.create(owner=emp, name="RecTech", industry="AI", location="Remote")
    EmployerProfile.objects.create(user=emp, company=company)

    py = Skill.objects.create(name="Python")
    dj = Skill.objects.create(name="Django")
    pg = Skill.objects.create(name="PostgreSQL")
    figma = Skill.objects.create(name="Figma")

    strong_match = Job.objects.create(
        company=company,
        posted_by=emp,
        title="Backend Python Django Engineer",
        description="Build APIs.",
        workplace_type=Job.WorkplaceType.REMOTE,
        location="Remote",
        status=Job.Status.ACTIVE,
    )
    strong_match.required_skills.set([py, dj, pg])

    weak_match = Job.objects.create(
        company=company,
        posted_by=emp,
        title="Brand Designer",
        description="Design interfaces.",
        workplace_type=Job.WorkplaceType.ON_SITE,
        location="Paris, France",
        status=Job.Status.ACTIVE,
    )
    weak_match.required_skills.set([figma])

    seeker = User.objects.create_user(
        email="rec_seeker@wejob.test", password="Password123!", role=User.Role.JOB_SEEKER
    )
    profile = JobSeekerProfile.objects.create(
        user=seeker, headline="Senior Python Django Developer", location="Berlin"
    )
    profile.skills.set([py, dj])

    client = APIClient()
    client.force_authenticate(user=emp)
    assert client.get(reverse("recommended-job-list")).status_code == 403

    client.force_authenticate(user=seeker)
    res = client.get(reverse("recommended-job-list"))
    assert res.status_code == 200
    results = res.json()["results"]
    assert len(results) == 2
    assert results[0]["id"] == strong_match.id
    assert results[0]["match_score"] > results[1]["match_score"]
    assert set(results[0]["matched_skills"]) == {"Python", "Django"}

    # Applying excludes that job from future recommendations
    Application.objects.create(job=strong_match, applicant=seeker)
    res_after = client.get(reverse("recommended-job-list"))
    ids_after = [j["id"] for j in res_after.json()["results"]]
    assert strong_match.id not in ids_after


@pytest.mark.django_db
def test_job_report_and_admin_moderation_analytics():
    admin_user = User.objects.create_superuser(
        email="admin@mod.test", password="Password123!", first_name="Root", last_name="Admin"
    )
    emp = User.objects.create_user(
        email="emp@mod.test", password="Password123!", role=User.Role.EMPLOYER
    )
    company = Company.objects.create(
        owner=emp, name="ModCo", industry="FinTech", location="London", is_verified=False
    )
    EmployerProfile.objects.create(user=emp, company=company)
    cat = JobCategory.objects.create(name="Engineering", icon_name="Code2")
    job = Job.objects.create(
        company=company,
        posted_by=emp,
        category=cat,
        title="Suspicious High Pay Role",
        description="Too good to be true.",
        location="Remote",
        status=Job.Status.ACTIVE,
    )
    seeker = User.objects.create_user(
        email="reporter@mod.test", password="Password123!", role=User.Role.JOB_SEEKER
    )

    client = APIClient()

    # Non-admin blocked from /api/admin/*
    client.force_authenticate(user=seeker)
    assert client.get(reverse("admin-analytics")).status_code == 403

    # Seeker reports suspicious job (duplicate prevented)
    rep_res = client.post(
        reverse("job-report-create"),
        {"job_id": job.id, "reason": "scam", "details": "Requests upfront fee."},
        format="json",
    )
    assert rep_res.status_code == 201
    report_id = rep_res.json()["id"]
    assert (
        client.post(
            reverse("job-report-create"),
            {"job_id": job.id, "reason": "spam"},
            format="json",
        ).status_code
        == 400
    )

    # Admin inspects analytics, verifies company, resolves report & closes job
    client.force_authenticate(user=admin_user)
    analytics = client.get(reverse("admin-analytics")).json()
    assert analytics["overview"]["pending_reports_count"] == 1
    assert analytics["overview"]["total_companies"] == 1

    verify_res = client.patch(
        reverse("admin-company-update", kwargs={"pk": company.id}),
        {"is_verified": True, "is_featured": True},
        format="json",
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["is_verified"] is True

    mod_res = client.patch(
        reverse("admin-report-update", kwargs={"pk": report_id}),
        {"status": JobReport.Status.RESOLVED, "admin_notes": "Confirmed scam.", "close_job": True},
        format="json",
    )
    assert mod_res.status_code == 200
    assert mod_res.json()["status"] == JobReport.Status.RESOLVED
    job.refresh_from_db()
    assert job.status == Job.Status.CLOSED

    # Admin cannot deactivate themselves, but can suspend another user
    assert (
        client.patch(
            reverse("admin-user-update", kwargs={"pk": admin_user.id}),
            {"is_active": False},
            format="json",
        ).status_code
        == 400
    )
    suspend_res = client.patch(
        reverse("admin-user-update", kwargs={"pk": emp.id}),
        {"is_active": False},
        format="json",
    )
    assert suspend_res.status_code == 200
    assert suspend_res.json()["is_active"] is False
