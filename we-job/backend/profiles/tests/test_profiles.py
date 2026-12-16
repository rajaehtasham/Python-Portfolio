import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APIClient

User = get_user_model()

VALID_PDF = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF"
VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"


@pytest.mark.django_db
def test_seeker_profile_update_skills_education_and_experience(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    seeker = User.objects.create_user(
        email="seeker@wejob.test",
        password="Password123!",
        first_name="Nadia",
        last_name="Tariq",
        role=User.Role.JOB_SEEKER,
    )
    employer = User.objects.create_user(
        email="employer@wejob.test",
        password="Password123!",
        first_name="Ali",
        last_name="Raza",
        role=User.Role.EMPLOYER,
    )

    client = APIClient()

    # Employer cannot access seeker profile endpoint
    client.force_authenticate(user=employer)
    assert client.get(reverse("seeker-profile-me")).status_code == 403

    # Seeker can fetch and update profile + skills
    client.force_authenticate(user=seeker)
    res = client.patch(
        reverse("seeker-profile-me"),
        {
            "headline": "Backend Python & Django Developer",
            "location": "Lahore, Pakistan",
            "bio": "Building scalable REST APIs and PostgreSQL systems.",
            "linkedin_url": "https://linkedin.com/in/nadia-tariq",
            "github_url": "https://github.com/nadia-tariq",
            "skill_names": ["Python", "Django", "PostgreSQL"],
        },
        format="json",
    )
    assert res.status_code == 200
    data = res.json()
    assert data["headline"] == "Backend Python & Django Developer"
    assert [s["name"] for s in data["skills"]] == ["Django", "PostgreSQL", "Python"]

    # Add education
    edu_res = client.post(
        reverse("seeker-education-list"),
        {
            "institution": "NUST",
            "degree": "BS Computer Science",
            "field_of_study": "Software Engineering",
            "start_date": "2020-09-01",
            "end_date": "2024-06-15",
            "is_current": False,
        },
        format="json",
    )
    assert edu_res.status_code == 201

    # Add work experience
    exp_res = client.post(
        reverse("seeker-experience-list"),
        {
            "company_name": "Northstar Cloud",
            "job_title": "Junior Backend Engineer",
            "location": "Remote",
            "start_date": "2024-07-01",
            "is_current": True,
        },
        format="json",
    )
    assert exp_res.status_code == 201

    full_res = client.get(reverse("seeker-profile-me"))
    assert len(full_res.json()["educations"]) == 1
    assert len(full_res.json()["experiences"]) == 1


@pytest.mark.django_db
def test_resume_and_avatar_upload_validation(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    seeker = User.objects.create_user(
        email="cv@wejob.test",
        password="Password123!",
        role=User.Role.JOB_SEEKER,
    )
    client = APIClient()
    client.force_authenticate(user=seeker)
    url = reverse("seeker-profile-me")

    # Reject non-PDF extension
    bad_ext = SimpleUploadedFile("notes.txt", b"hello", content_type="text/plain")
    assert client.patch(url, {"resume": bad_ext}, format="multipart").status_code == 400

    # Reject fake PDF (bad magic header)
    fake_pdf = SimpleUploadedFile("fake.pdf", b"NOT_A_PDF_FILE", content_type="application/pdf")
    assert client.patch(url, {"resume": fake_pdf}, format="multipart").status_code == 400

    # Reject oversized PDF (> 5 MB)
    huge_pdf = SimpleUploadedFile("big.pdf", b"%PDF-" + b"0" * (5 * 1024 * 1024 + 10), content_type="application/pdf")
    assert client.patch(url, {"resume": huge_pdf}, format="multipart").status_code == 400

    # Accept valid PDF and valid PNG
    good_pdf = SimpleUploadedFile("resume.pdf", VALID_PDF, content_type="application/pdf")
    good_png = SimpleUploadedFile("avatar.png", VALID_PNG, content_type="image/png")
    ok_res = client.patch(url, {"resume": good_pdf, "profile_picture": good_png}, format="multipart")
    assert ok_res.status_code == 200
    assert ok_res.json()["resume_filename"].endswith(".pdf")
    assert ok_res.json()["profile_picture_url"] is not None

    # Delete resume endpoint
    del_res = client.delete(reverse("seeker-profile-resume-delete"))
    assert del_res.status_code == 200
    assert client.get(url).json()["resume_url"] is None
