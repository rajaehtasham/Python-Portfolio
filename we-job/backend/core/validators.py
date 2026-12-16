"""Secure file upload validators checking extension, size, and magic bytes."""

import os
from django.core.exceptions import ValidationError

MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_IMAGE_BYTES = 2 * 1024 * 1024   # 2 MB

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _read_header(file_obj, num_bytes=12):
    pos = file_obj.tell() if hasattr(file_obj, "tell") else 0
    try:
        header = file_obj.read(num_bytes)
    finally:
        if hasattr(file_obj, "seek"):
            file_obj.seek(pos)
    return header


def validate_pdf_resume(file_obj):
    """Validate uploaded resume is a real PDF under 5 MB."""
    ext = os.path.splitext(file_obj.name)[1].lower()
    if ext != ".pdf":
        raise ValidationError("Resume must be uploaded in PDF (.pdf) format.")

    if file_obj.size > MAX_RESUME_BYTES:
        raise ValidationError("Resume file size cannot exceed 5 MB.")

    header = _read_header(file_obj, 5)
    if not header.startswith(b"%PDF-"):
        raise ValidationError("Uploaded file is not a valid PDF document.")


def validate_image_file(file_obj):
    """Validate uploaded avatar/logo is a real PNG, JPEG, or WebP under 2 MB."""
    ext = os.path.splitext(file_obj.name)[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError("Image must be a PNG, JPG, JPEG, or WebP file.")

    if file_obj.size > MAX_IMAGE_BYTES:
        raise ValidationError("Image file size cannot exceed 2 MB.")

    header = _read_header(file_obj, 12)
    is_png = header.startswith(b"\x89PNG\r\n\x1a\n")
    is_jpeg = header.startswith(b"\xff\xd8\xff")
    is_webp = header[:4] == b"RIFF" and header[8:12] == b"WEBP"

    if not (is_png or is_jpeg or is_webp):
        raise ValidationError("Uploaded file content does not match a supported image format.")
