# WeJob — Full-Stack Job Marketplace

> **Tagline:** *Find Opportunities. Build Your Future.*

WeJob is a full-stack job marketplace connecting job seekers with employers and recruiters worldwide, built with **Django REST Framework**, **PostgreSQL**, **Redis / Django Channels**, and **React + Vite + Tailwind CSS**.

---

## Tech Stack

- **Backend:** Python 3.12, Django, Django REST Framework, SimpleJWT, `drf-spectacular` (OpenAPI/Swagger), PostgreSQL (with SQLite local fallback), Redis, Django Channels, Pytest
- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Lucide React, Inter Typography
- **Infrastructure (Phase 8):** Docker, Docker Compose, GitHub Actions CI

---

## Project Structure

```text
we-job/
├── backend/
│   ├── config/          # Settings (base/dev/prod), URLs, ASGI/WSGI
│   ├── accounts/        # Custom User model & authentication
│   ├── profiles/        # Job seeker profiles, skills, education, experience, CVs
│   ├── companies/       # Companies & employer profiles
│   ├── jobs/            # Job postings, categories, saved jobs, recommendations
│   ├── applications/    # Applications, status history, interviews, reports
│   ├── notifications/   # Real-time & in-app notifications
│   ├── messaging/       # Employer-candidate messaging
│   └── core/            # Shared permissions, health checks, public landing API
├── frontend/
│   └── src/
│       ├── components/  # Reusable UI primitives, cards, navigation
│       ├── context/     # Auth & Toast contexts
│       ├── hooks/       # Custom React hooks
│       ├── layouts/     # Public & Dashboard layouts
│       ├── pages/       # Public, Seeker, Employer, and Admin pages
│       └── services/    # Axios API client & endpoint modules
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup (Phase 1)

### 1. Environment Variables
Copy `.env.example` to `.env` inside `we-job/`:
```bash
cp .env.example .env
```
By default, `.env.example` uses `DB_ENGINE=sqlite` so you can run locally without PostgreSQL installed. To connect PostgreSQL, set `DB_ENGINE=postgres` and configure `POSTGRES_*` values.

### 2. Backend Setup (Windows PowerShell)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver
```
- API Health Check: `http://127.0.0.1:8000/api/health/`
- Swagger UI Docs: `http://127.0.0.1:8000/api/docs/`

### 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
- Frontend App: `http://localhost:5173`

### 4. Running Backend Tests
```powershell
cd backend
.\.venv\Scripts\pytest
```

---

## Development Progress

- [x] **Phase 1:** Project architecture, custom User model, PostgreSQL/SQLite config, design system, and Landing Page connected to Django API
- [ ] **Phase 2:** JWT authentication, email verification, password reset, role permissions, Login/Register UI
- [ ] **Phase 3:** Seeker & Employer/Company profiles, PDF resume & logo uploads
- [ ] **Phase 4:** Job CRUD, advanced search/filtering, Job Details, Saved Jobs
- [ ] **Phase 5:** Application workflow, status history, employer applicant review
- [ ] **Phase 6:** Dashboards, real-time notifications, interviews & messaging
- [ ] **Phase 7:** Admin moderation, skill-matching recommendations, analytics
- [ ] **Phase 8:** Full test coverage, Docker Compose, GitHub Actions CI/CD
