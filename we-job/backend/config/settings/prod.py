"""Production settings for WeJob."""

import os
from .base import *  # noqa: F401, F403

DEBUG = False

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CSRF_TRUSTED_ORIGINS", "http://localhost,http://127.0.0.1,http://localhost:8080"
    ).split(",")
    if origin.strip()
]

SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
