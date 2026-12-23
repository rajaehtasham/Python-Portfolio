from datetime import timedelta
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from applications.models import Application, Interview
from companies.models import Company, EmployerProfile
from jobs.models import Job
from notifications.models import Notification

User = get_user_model()


@pytest.mark.django_db
def test_interview_lifecycle_reschedule_cancel_and_isolation():
    emp1 = User.objects.create_user(
        email="emp1@int.test", password="Password123!", role=User.Role.EMPLOYER
    )
    comp1 = Company.objects.create(owner=emp1, name="IntOne", industry="Tech", location="Remote")
    EmployerProfile.objects.create(user=emp1, company=comp1)
    job1 = Job.objects.create(
        company=comp1, posted_by=emp1, title="QA Engineer", description="Test systems.", location="Remote"
    )

    emp2 = User.objects.create_user(
        email="emp2@int.test", password="Password123!", role=User.Role.EMPLOYER
    )
    comp2 = Company.objects.create(owner=emp2, name="IntTwo", industry="Tech", location="Remote")
    EmployerProfile.objects.create(user=emp2, company=comp2)

    seeker = User.objects.create_user(
        email="cand@int.test", password="Password123!", role=User.Role.JOB_SEEKER
    )
    app = Application.objects.create(job=job1, applicant=seeker)

    client = APIClient()

    # Seeker cannot schedule an interview
    client.force_authenticate(user=seeker)
    scheduled_time = (timezone.now() + timedelta(days=2)).isoformat()
    assert (
        client.post(
            reverse("interview-list-create"),
            {"application_id": app.id, "scheduled_at": scheduled_time},
            format="json",
        ).status_code
        == 403
    )

    # Employer 2 cannot schedule on Employer 1's application
    client.force_authenticate(user=emp2)
    assert (
        client.post(
            reverse("interview-list-create"),
            {"application_id": app.id, "scheduled_at": scheduled_time},
            format="json",
        ).status_code
        == 403
    )

    # Employer 1 schedules interview
    client.force_authenticate(user=emp1)
    create_res = client.post(
        reverse("interview-list-create"),
        {
            "application_id": app.id,
            "interview_type": Interview.InterviewType.TECHNICAL,
            "scheduled_at": scheduled_time,
            "duration_minutes": 60,
            "meeting_link": "https://meet.example.com/tech-1",
        },
        format="json",
    )
    assert create_res.status_code == 201
    interview_id = create_res.json()["id"]

    # Employer 2 cannot update Employer 1's interview
    client.force_authenticate(user=emp2)
    assert (
        client.patch(
            reverse("interview-detail-update", kwargs={"pk": interview_id}),
            {"status": Interview.Status.CANCELLED},
            format="json",
        ).status_code
        == 404
    )

    # Employer 1 reschedules interview -> seeker gets interview_updated notification
    client.force_authenticate(user=emp1)
    patch_res = client.patch(
        reverse("interview-detail-update", kwargs={"pk": interview_id}),
        {"status": Interview.Status.RESCHEDULED, "notes": "Moved 1 hour later."},
        format="json",
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == Interview.Status.RESCHEDULED
    assert Notification.objects.filter(
        recipient=seeker, notification_type=Notification.Type.INTERVIEW_UPDATED
    ).exists()

    # Seeker can list their scheduled interviews
    client.force_authenticate(user=seeker)
    list_res = client.get(reverse("interview-list-create"))
    assert list_res.status_code == 200
    assert list_res.json()["count"] == 1
