import pytest
from channels.db import database_sync_to_async
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken

from config.asgi import application
from companies.models import Company, EmployerProfile
from jobs.models import Job
from messaging.models import Conversation
from notifications.models import Notification
from notifications.services import create_and_dispatch_notification

User = get_user_model()


@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
async def test_notification_websocket_auth_and_delivery():
    user = await database_sync_to_async(User.objects.create_user)(
        email="ws_user@wejob.test",
        password="Password123!",
        first_name="Web",
        last_name="Socket",
        role=User.Role.JOB_SEEKER,
    )
    token = str(AccessToken.for_user(user))

    # Unauthenticated connection rejected
    anon_comm = WebsocketCommunicator(application, "/ws/notifications/")
    connected, close_code = await anon_comm.connect()
    assert not connected
    assert close_code == 4001

    # Authenticated connection receives live dispatched notification
    authed_comm = WebsocketCommunicator(application, f"/ws/notifications/?token={token}")
    connected, _ = await authed_comm.connect()
    assert connected

    await database_sync_to_async(create_and_dispatch_notification)(
        recipient=user,
        notification_type=Notification.Type.SYSTEM,
        title="Welcome to WeJob",
        message="Real-time alerts connected.",
        link="/seeker/dashboard",
    )
    payload = await authed_comm.receive_json_from()
    assert payload["event"] == "notification"
    assert payload["notification"]["title"] == "Welcome to WeJob"
    await authed_comm.disconnect()


@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
async def test_messaging_websocket_participant_guard():
    def _setup():
        emp = User.objects.create_user(
            email="ws_emp@wejob.test", password="Password123!", role=User.Role.EMPLOYER
        )
        comp = Company.objects.create(owner=emp, name="WS Co", industry="Tech", location="Remote")
        EmployerProfile.objects.create(user=emp, company=comp)
        job = Job.objects.create(
            company=comp, posted_by=emp, title="WS Engineer", description="Sockets", location="Remote"
        )
        cand = User.objects.create_user(
            email="ws_cand@wejob.test", password="Password123!", role=User.Role.JOB_SEEKER
        )
        outsider = User.objects.create_user(
            email="ws_out@wejob.test", password="Password123!", role=User.Role.JOB_SEEKER
        )
        conv = Conversation.objects.create(employer=emp, candidate=cand, job=job)
        return cand, outsider, conv

    cand, outsider, conv = await database_sync_to_async(_setup)()

    outsider_token = str(AccessToken.for_user(outsider))
    out_comm = WebsocketCommunicator(
        application, f"/ws/messages/{conv.id}/?token={outsider_token}"
    )
    connected, close_code = await out_comm.connect()
    assert not connected
    assert close_code == 4003

    cand_token = str(AccessToken.for_user(cand))
    cand_comm = WebsocketCommunicator(
        application, f"/ws/messages/{conv.id}/?token={cand_token}"
    )
    connected, _ = await cand_comm.connect()
    assert connected
    await cand_comm.disconnect()
