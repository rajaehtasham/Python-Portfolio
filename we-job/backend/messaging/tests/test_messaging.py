import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from applications.models import Application
from companies.models import Company, EmployerProfile
from jobs.models import Job
from notifications.models import Notification

User = get_user_model()


@pytest.mark.django_db
def test_employer_candidate_messaging_isolation_and_notifications():
    emp = User.objects.create_user(
        email="hiring@msg.test",
        password="Password123!",
        first_name="Maya",
        last_name="Lin",
        role=User.Role.EMPLOYER,
    )
    company = Company.objects.create(
        owner=emp, name="MsgCorp", industry="Software", location="Remote"
    )
    EmployerProfile.objects.create(user=emp, company=company)
    job = Job.objects.create(
        company=company,
        posted_by=emp,
        title="Full-Stack Developer",
        description="React + Django.",
        location="Remote",
        status=Job.Status.ACTIVE,
    )

    seeker = User.objects.create_user(
        email="cand@msg.test",
        password="Password123!",
        first_name="Noah",
        last_name="Kim",
        role=User.Role.JOB_SEEKER,
    )
    outsider = User.objects.create_user(
        email="outsider@msg.test",
        password="Password123!",
        first_name="Other",
        last_name="User",
        role=User.Role.JOB_SEEKER,
    )

    app = Application.objects.create(job=job, applicant=seeker, cover_letter="Hi!")

    client = APIClient()

    # Employer starts conversation linked to application
    client.force_authenticate(user=emp)
    conv_res = client.post(
        reverse("conversation-list-create"),
        {"application_id": app.id},
        format="json",
    )
    assert conv_res.status_code == 200
    conv_id = conv_res.json()["id"]

    # Employer sends message -> seeker notified
    send_res = client.post(
        reverse("conversation-send-message", kwargs={"pk": conv_id}),
        {"body": "Hi Noah, are you free for a quick call tomorrow?"},
        format="json",
    )
    assert send_res.status_code == 201
    assert Notification.objects.filter(
        recipient=seeker, notification_type=Notification.Type.NEW_MESSAGE
    ).exists()

    # Outsider cannot read or send in conversation
    client.force_authenticate(user=outsider)
    assert client.get(reverse("conversation-detail", kwargs={"pk": conv_id})).status_code == 404
    assert (
        client.post(
            reverse("conversation-send-message", kwargs={"pk": conv_id}),
            {"body": "Intruder"},
            format="json",
        ).status_code
        == 404
    )

    # Seeker sees unread_count=1 in list, reads conversation (marks read), and replies
    client.force_authenticate(user=seeker)
    list_res = client.get(reverse("conversation-list-create"))
    assert list_res.status_code == 200
    assert list_res.json()[0]["unread_count"] == 1

    detail_res = client.get(reverse("conversation-detail", kwargs={"pk": conv_id}))
    assert detail_res.status_code == 200
    assert len(detail_res.json()["messages"]) == 1

    reply_res = client.post(
        reverse("conversation-send-message", kwargs={"pk": conv_id}),
        {"body": "Yes! Tomorrow at 2 PM UTC works great."},
        format="json",
    )
    assert reply_res.status_code == 201
    assert Notification.objects.filter(
        recipient=emp, notification_type=Notification.Type.NEW_MESSAGE
    ).exists()
