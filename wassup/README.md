# Wassup

**Your people. Your conversations. One place.**

Wassup is a full-stack, real-time messaging and collaboration platform built with **Django**, **Django REST Framework**, **Django Channels (WebSockets)**, **PostgreSQL**, **Redis**, **React**, **Vite**, and **Tailwind CSS**.

---

## Key Features

### Real-Time Messaging & Collaboration
- **Direct (1-to-1) Messaging:** Instant WebSocket delivery with PostgreSQL/SQLite persistence, paginated message history, replies, edits, soft-deletes, and emoji reactions.
- **Group Conversations:** Create groups, edit group metadata, manage members, and enforce `owner` / `admin` / `member` role permissions.
- **Live Presence & Indicators:** Online/offline status, `last_seen` timestamps, debounced typing indicators, delivery confirmations, read receipts, and unread counters.
- **File Sharing & Media Gallery:** Validated image uploads (Pillow verification) and safe document sharing with size limits, member-only download authorization, and a shared media/documents panel.
- **Conversation Controls:** Mute, archive/unarchive, pin conversations, and search within conversations.

### Dedicated Notifications & Security
- **Real-Time Notifications:** Persisted notification feed + live WebSocket push for new messages and group invitations, with mark-read and mark-all-read actions.
- **JWT Authentication & Security:** Email/username login, Simple JWT access/refresh token rotation with logout blacklisting, password validation, auth rate throttling, user blocking, and WebSocket JWT handshake middleware.

### UI/UX Design
- Three-column responsive desktop layout (Sidebar, Chat Area, Collapsible Info Panel) with a mobile-first list-to-chat navigation flow.
- Light and dark themes with Inter typography and Wassup's design palette (`#101828`, `#4361EE`, `#F7F8FC`, `#12B76A`).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS v4, React Router, Zustand, Axios, Lucide React, Framer Motion, Vitest |
| **Backend** | Python 3.12, Django 5.1, Django REST Framework, Simple JWT, Django Channels, Daphne (ASGI), drf-spectacular, Pillow |
| **Data & Infra** | PostgreSQL (production), SQLite (local fallback), Redis (channel layers & cache), Docker, Docker Compose, GitHub Actions |

---

## Project Structure

```text
wassup/
├── backend/
│   ├── apps/
│   │   ├── accounts/         # Custom User, JWT auth, profiles, search, presence
│   │   ├── contacts/         # User blocking & enforcement
│   │   ├── conversations/    # Direct & group chats, roles, mute/archive/pin
│   │   ├── messaging/        # Messages, files, reactions, receipts, WS consumer
│   │   └── notifications/    # Notification persistence & WS dispatch
│   ├── config/               # Settings (base/local/production), ASGI, WS middleware, URLs
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI primitives (Avatar, Modal, Skeleton, Toast, ThemeToggle)
│   │   ├── features/         # Modular auth, sidebar, chat, info-panel, notifications
│   │   ├── layouts/          # AuthLayout
│   │   ├── pages/            # ChatPage, LoginPage, RegisterPage, NotificationsPage, SettingsPage
│   │   ├── services/         # Axios client with refresh interceptor & WebSocket manager
│   │   ├── stores/           # Zustand state stores
│   │   └── utils/            # Date formatting helpers
│   ├── Dockerfile
│   └── nginx.conf
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   └── openapi-schema.yaml
└── docker-compose.yml
```

---

## Quick Start (Local Development)

### 1. Backend
```powershell
cd wassup/backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\daphne.exe -b 127.0.0.1 -p 8000 config.asgi:application
```

### 2. Frontend
```powershell
cd wassup/frontend
npm install
Copy-Item .env.example .env
npm run dev
```

---

## API Documentation

- **Swagger UI:** `http://localhost:8000/api/docs/`
- **ReDoc:** `http://localhost:8000/api/redoc/`
- **OpenAPI Schema:** `http://localhost:8000/api/schema/` (exported in [`docs/openapi-schema.yaml`](docs/openapi-schema.yaml))
- **Health Check:** `http://localhost:8000/health/`

---

## Running Tests

### Backend (`pytest` + `ruff`)
```powershell
cd wassup/backend
.\.venv\Scripts\pytest.exe -v
.\.venv\Scripts\ruff.exe check .
```

### Frontend (`vitest` + production build)
```powershell
cd wassup/frontend
npm test
npm run build
```

---

## Docker Compose (Production Stack)

```bash
cd wassup
cp .env.docker.example .env
docker compose up --build -d
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full details.
