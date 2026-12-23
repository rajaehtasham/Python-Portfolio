from datetime import timedelta
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from applications.models import Application
from companies.models import Company, EmployerProfile
from jobs.models import Job
from notifications.models import Notification

User = get_user_model()


@pytest.mark.django_db
def test_notifications_and_dashboard_summary_end_to_end():
    emp = User.objects.create_user(
        email="emp@dash.test",
        password="Password123!",
        first_name="Elena",
        last_name="Vance",
        role=User.Role.EMPLOYER,
    )
    company = Company.objects.create(
        owner=emp, name="DashCorp", industry="Tech", location="Remote"
    )
    EmployerProfile.objects.create(user=emp, company=company)
    job = Job.objects.create(
        company=company,
        posted_by=emp,
        title="Platform Engineer",
        description="Build APIs.",
        location="Remote",
        status=Job.Status.ACTIVE,
    )

    seeker = User.objects.create_user(
        email="seeker@dash.test",
        password="Password123!",
        first_name="Liam",
        last_name="Chen",
        role=User.Role.JOB_SEEKER,
    )

    client = APIClient()

    # Seeker applies -> employer receives notification
    client.force_authenticate(user=seeker)
    apply_res = client.post(
        reverse("seeker-application-list-create"),
        {"job_id": job.id, "cover_letter": "Interested!"},
        format="json",
    )
    assert apply_res.status_code == 201
    app_id = apply_res.json()["id"]

    # Employer checks notifications & dashboard summary
    client.force_authenticate(user=emp)
    notif_res = client.get(reverse("notification-list"))
    assert notif_res.status_code == 200
    assert notif_res.json()["unread_count"] == 1
    notif_id = notif_res.json()["results"][0]["id"]
    assert notif_res.json()["results"][0]["notification_type"] == Notification.Type.APPLICATION_SUBMITTED

    # Mark single notification read
    read_res = client.post(reverse("notification-mark-read", kwargs={"pk": notif_id}))
    assert read_res.status_code == 200
    assert read_res.json()["is_read"] is True

    # Employer schedules interview -> application moves to interview_scheduled + seeker notified
    interview_at = (timezone.now() + timedelta(days=3)).isoformat()
    int_res = client.post(
        reverse("interview-list-create"),
        {
            "application_id": app_id,
            "interview_type": "video",
            "scheduled_at": interview_at,
            "duration_minutes": 45,
            "meeting_link": "https://meet.example.com/wejob-1",
            "notes": "System design round.",
        },
        format="json",
    )
    assert int_res.status_code == 201
    assert Application.objects.get(pk=app_id).status == Application.Status.INTERVIEW_SCHEDULED

    emp_dash = client.get(reverse("api-dashboard-summary")).json()
    assert emp_dash["stats"]["active_jobs_count"] == 1
    assert emp_dash["stats"]["total_applicants"] == 1
    assert emp_dash["stats"]["interviews_upcoming"] == 1

    # Seeker checks dashboard, notifications, and mark-all-read
    client.force_authenticate(user=seeker)
    seeker_dash = client.get(reverse("api-dashboard-summary")).json()
    assert seeker_dash["stats"]["applications_total"] == 1
    assert seeker_dash["stats"]["interviews_upcoming"] == 1
    assert seeker_dash["stats"]["unread_notifications"] >= 1

    mark_all = client.post(reverse("notification-mark-all-read"))
    assert mark_all.status_code == 200
    assert mark_all.json()["unread_count"] == 0
