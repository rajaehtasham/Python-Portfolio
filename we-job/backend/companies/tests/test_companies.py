import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APIClient

from jobs.models import Job

User = get_user_model()
VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"


@pytest.mark.django_db
def test_employer_company_create_update_and_public_detail(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    seeker = User.objects.create_user(
        email="seeker2@wejob.test", password="Password123!", role=User.Role.JOB_SEEKER
    )
    employer = User.objects.create_user(
        email="hr@acme.test", password="Password123!", role=User.Role.EMPLOYER
    )

    client = APIClient()

    # Seeker cannot access employer company endpoint
    client.force_authenticate(user=seeker)
    assert client.get(reverse("employer-company-me")).status_code == 403

    # Employer creates company with valid PNG logo
    client.force_authenticate(user=employer)
    logo = SimpleUploadedFile("logo.png", VALID_PNG, content_type="image/png")
    create_res = client.patch(
        reverse("employer-company-me"),
        {
            "name": "Acme Cloud Systems",
            "industry": "Developer Tools",
            "location": "Berlin, Germany",
            "company_size": "50-100 employees",
            "website": "https://acme.example.com",
            "tagline": "Fast cloud workflows.",
            "description": "Building developer deployment tools.",
            "employer_job_title": "Head of Talent",
            "logo": logo,
        },
        format="multipart",
    )
    assert create_res.status_code == 201
    company_data = create_res.json()["company"]
    assert company_data["name"] == "Acme Cloud Systems"
    assert company_data["slug"] == "acme-cloud-systems"
    assert company_data["logo_url"] is not None
    assert create_res.json()["employer_job_title"] == "Head of Talent"

    # Reject invalid logo file
    bad_logo = SimpleUploadedFile("bad.exe", b"MZ123", content_type="application/octet-stream")
    assert (
        client.patch(reverse("employer-company-me"), {"logo": bad_logo}, format="multipart").status_code
        == 400
    )

    # Create an active job for Acme Cloud Systems and verify public detail endpoint
    from companies.models import Company

    company = Company.objects.get(slug="acme-cloud-systems")
    Job.objects.create(
        company=company,
        posted_by=employer,
        title="Platform Engineer",
        description="Operate distributed services.",
        location="Remote",
        status=Job.Status.ACTIVE,
    )

    client.force_authenticate(user=None)
    detail_res = client.get(reverse("public-company-detail", kwargs={"slug": "acme-cloud-systems"}))
    assert detail_res.status_code == 200
    assert detail_res.json()["open_jobs_count"] == 1
    assert detail_res.json()["active_jobs"][0]["title"] == "Platform Engineer"
