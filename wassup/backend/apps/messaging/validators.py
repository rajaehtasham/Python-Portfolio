"""File upload validation for Wassup chat attachments."""
from pathlib import Path

from django.conf import settings
from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
DOCUMENT_EXTENSIONS = {".pdf", ".txt", ".doc", ".docx", ".xls", ".xlsx", ".csv", ".md", ".zip"}
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}


def validate_chat_attachment(uploaded_file) -> tuple[str, str, int]:
    """Validate uploaded attachment size and type.

    Returns (attachment_type, sanitized_name, size_bytes).
    """
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if uploaded_file.size > max_bytes:
        raise ValidationError(
            {"attachment": f"File size must not exceed {settings.MAX_UPLOAD_SIZE_MB} MB."}
        )

    filename = Path(uploaded_file.name).name
    ext = Path(filename).suffix.lower()

    if ext in IMAGE_EXTENSIONS:
        try:
            img = Image.open(uploaded_file)
            img.verify()
            if img.format not in ALLOWED_IMAGE_FORMATS:
                raise ValidationError({"attachment": "Unsupported image format."})
            uploaded_file.seek(0)
        except (UnidentifiedImageError, OSError):
            raise ValidationError({"attachment": "Uploaded file is not a valid image."})
        return "image", filename, uploaded_file.size

    if ext in DOCUMENT_EXTENSIONS:
        return "document", filename, uploaded_file.size

    raise ValidationError(
        {
            "attachment": (
                "Unsupported file type. Allowed images: jpg, png, webp, gif. "
                "Allowed documents: pdf, txt, doc, docx, xls, xlsx, csv, md, zip."
            )
        }
    )
