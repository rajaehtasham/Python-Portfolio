from datetime import timedelta
import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from applications.models import Application, ApplicationStatusHistory
from companies.models import Company, EmployerProfile
from jobs.models import Job, Skill
from profiles.models import JobSeekerProfile

User = get_user_model()


def _create_employer_and_job(email, company_name, job_title="Backend Engineer", status=Job.Status.ACTIVE):
    emp = User.objects.create_user(
        email=email,
        password="Password123!",
        first_name="Hiring",
        last_name="Lead",
        role=User.Role.EMPLOYER,
    )
    company = Company.objects.create(
        owner=emp,
        name=company_name,
        industry="Software",
        location="Remote",
        is_verified=True,
    )
    EmployerProfile.objects.create(user=emp, company=company)
    job = Job.objects.create(
        company=company,
        posted_by=emp,
        title=job_title,
        description="Build reliable platform APIs.",
        location="Remote",
        status=status,
        application_deadline=timezone.now().date() + timedelta(days=15),
    )
    return emp, company, job


@pytest.mark.django_db
def test_seeker_apply_prevent_duplicate_and_withdraw(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    emp, _, active_job = _create_employer_and_job("hr@alpha.test", "Alpha Corp")
    _, _, closed_job = _create_employer_and_job(
        "hr2@alpha.test", "Alpha Two", job_title="Closed Role", status=Job.Status.CLOSED
    )

    seeker = User.objects.create_user(
        email="alex@seeker.test",
        password="Password123!",
        first_name="Alex",
        last_name="Rivera",
        role=User.Role.JOB_SEEKER,
    )
    profile = JobSeekerProfile.objects.create(
        user=seeker,
        headline="Senior Python Developer",
        location="Berlin, Germany",
    )
    py_skill = Skill.objects.create(name="Python")
    profile.skills.add(py_skill)
    profile.resume = SimpleUploadedFile(
        "alex_cv.pdf", b"%PDF-1.4\n%test resume\n", content_type="application/pdf"
    )
    profile.save()

    client = APIClient()

    # Employer cannot apply
    client.force_authenticate(user=emp)
    assert (
        client.post(
            reverse("seeker-application-list-create"),
            {"job_id": active_job.id, "cover_letter": "Hi"},
            format="json",
        ).status_code
        == 403
    )

    # Seeker cannot apply to closed job
    client.force_authenticate(user=seeker)
    assert (
        client.post(
            reverse("seeker-application-list-create"),
            {"job_id": closed_job.id, "cover_letter": "Please consider me"},
            format="json",
        ).status_code
        == 400
    )

    # Seeker applies using profile resume fallback
    apply_res = client.post(
        reverse("seeker-application-list-create"),
        {"job_id": active_job.id, "cover_letter": "Excited to join Alpha Corp."},
        format="json",
    )
    assert apply_res.status_code == 201
    app_data = apply_res.json()
    app_id = app_data["id"]
    assert app_data["status"] == Application.Status.SUBMITTED
    assert app_data["resume_filename"] == "alex_cv.pdf"
    assert len(app_data["status_history"]) == 1
    assert "employer_notes" not in app_data

    # Duplicate application blocked
    dup_res = client.post(
        reverse("seeker-application-list-create"),
        {"job_id": active_job.id, "cover_letter": "Applying twice"},
        format="json",
    )
    assert dup_res.status_code == 400

    # Job detail reflects applied state
    detail_res = client.get(reverse("public-job-detail", kwargs={"slug": active_job.slug}))
    assert detail_res.status_code == 200
    assert detail_res.json()["has_applied"] is True
    assert detail_res.json()["my_application"]["id"] == app_id

    # Withdraw application records status history
    withdraw_res = client.post(reverse("seeker-application-withdraw", kwargs={"pk": app_id}))
    assert withdraw_res.status_code == 200
    assert withdraw_res.json()["status"] == Application.Status.WITHDRAWN
    assert len(withdraw_res.json()["status_history"]) == 2

    # Cannot withdraw twice
    assert client.post(reverse("seeker-application-withdraw", kwargs={"pk": app_id})).status_code == 400


@pytest.mark.django_db
def test_employer_applicant_review_isolation_and_status_history(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    emp1, _, job1 = _create_employer_and_job("owner1@co.test", "Northstar")
    emp2, _, _ = _create_employer_and_job("owner2@co.test", "OtherCo")

    seeker = User.objects.create_user(
        email="sam@candidate.test",
        password="Password123!",
        first_name="Sam",
        last_name="Patel",
        role=User.Role.JOB_SEEKER,
    )
    JobSeekerProfile.objects.create(user=seeker, headline="Full-Stack Engineer")

    client = APIClient()
    client.force_authenticate(user=seeker)
    custom_pdf = SimpleUploadedFile(
        "custom_sam.pdf", b"%PDF-1.4\n%custom cv\n", content_type="application/pdf"
    )
    create_res = client.post(
        reverse("seeker-application-list-create"),
        {"job_id": job1.id, "cover_letter": "Here is my custom CV.", "resume": custom_pdf},
        format="multipart",
    )
    assert create_res.status_code == 201
    app_id = create_res.json()["id"]

    # Cross-company isolation: emp2 cannot see or update emp1's applicants
    client.force_authenticate(user=emp2)
    assert client.get(reverse("employer-application-list")).json()["count"] == 0
    assert client.get(reverse("employer-application-detail", kwargs={"pk": app_id})).status_code == 404
    assert (
        client.patch(
            reverse("employer-application-detail", kwargs={"pk": app_id}),
            {"status": "shortlisted"},
            format="json",
        ).status_code
        == 404
    )

    # emp1 lists, inspects, and updates application status + internal notes
    client.force_authenticate(user=emp1)
    list_res = client.get(reverse("employer-application-list"), {"job": job1.id})
    assert list_res.status_code == 200
    assert list_res.json()["count"] == 1
    assert list_res.json()["results"][0]["applicant"]["full_name"] == "Sam Patel"
    assert "custom_sam" in list_res.json()["results"][0]["resume_filename"]

    patch_res = client.patch(
        reverse("employer-application-detail", kwargs={"pk": app_id}),
        {
            "status": Application.Status.SHORTLISTED,
            "employer_notes": "Strong Django + React background.",
            "status_note": "Moved to shortlist after CV review.",
        },
        format="json",
    )
    assert patch_res.status_code == 200
    data = patch_res.json()
    assert data["status"] == Application.Status.SHORTLISTED
    assert data["employer_notes"] == "Strong Django + React background."
    assert len(data["status_history"]) == 2
    assert data["status_history"][1]["to_status"] == Application.Status.SHORTLISTED
    assert data["status_history"][1]["note"] == "Moved to shortlist after CV review."

    # Seeker sees status & history, never employer_notes
    client.force_authenticate(user=seeker)
    seeker_detail = client.get(reverse("seeker-application-detail", kwargs={"pk": app_id})).json()
    assert seeker_detail["status"] == Application.Status.SHORTLISTED
    assert "employer_notes" not in seeker_detail
    assert ApplicationStatusHistory.objects.filter(application_id=app_id).count() == 2
