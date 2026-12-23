# Wassup Deployment Guide

## 1. Local Development (Windows / macOS / Linux)

When `DATABASE_URL` and `REDIS_URL` are left empty in `backend/.env`, Wassup automatically runs on **SQLite** and Channels **InMemoryChannelLayer**—no local PostgreSQL or Redis installation required.

### Backend
```powershell
cd wassup/backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\daphne.exe -b 127.0.0.1 -p 8000 config.asgi:application
```

### Frontend
```powershell
cd wassup/frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## 2. Production Deployment with Docker Compose

1. Copy `.env.docker.example` to `.env` in `wassup/` and set strong values for `DJANGO_SECRET_KEY` and `POSTGRES_PASSWORD`.
2. Update `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` to match your domain.
3. Start the full stack (`postgres`, `redis`, `backend` Daphne ASGI, `frontend` Nginx):

```bash
cd wassup
docker compose up --build -d
```

4. Verify service health:
```bash
curl http://localhost:8080/health/
```

## 3. Production HTTPS Checklist

- Terminate TLS at your reverse proxy (Caddy, Nginx, Cloudflare, or ALB) and forward `X-Forwarded-Proto: https`.
- Set `SECURE_SSL_REDIRECT=True` when serving behind HTTPS.
- Ensure `DJANGO_SECRET_KEY` is at least 50 random characters and never committed to version control.
- Note for GitHub Actions in a monorepo: copy `wassup/.github/workflows/ci.yml` to the repository root `.github/workflows/` if your GitHub repo roots above `wassup/`.
