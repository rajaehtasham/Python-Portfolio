import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

User = get_user_model()


@pytest.mark.django_db
def test_health_check_endpoint(client):
    response = client.get(reverse("health-check"))
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "wassup-backend"
    assert data["database"] == "connected"


@pytest.mark.django_db
def test_custom_user_creation():
    user = User.objects.create_user(
        email="alex@wassup.app",
        username="alex_dev",
        password="StrongPassword123!",
        display_name="Alex Rivera",
    )
    assert user.email == "alex@wassup.app"
    assert user.username == "alex_dev"
    assert user.full_display_name == "Alex Rivera"
    assert user.is_online is False
    assert user.check_password("StrongPassword123!")
