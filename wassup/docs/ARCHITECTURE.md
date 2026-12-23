# Wassup Architecture

**Tagline:** *Your people. Your conversations. One place.*

## 1. High-Level Topology

```text
React + Vite SPA (Nginx)
   ├── HTTPS REST (/api/v1/...) ──────────┐
   └── WebSocket (/ws/chat/?token=JWT) ────┼──► Daphne (Django ASGI)
                                           │      ├── accounts (Auth, JWT, Profiles, Presence)
                                           │      ├── contacts (User Blocking)
                                           │      ├── conversations (Direct, Groups, Preferences)
                                           │      ├── messaging (Messages, Files, Reactions, WS)
                                           │      └── notifications (Persisted + WS Dispatch)
                                           │
                                           ├──► PostgreSQL (Production) / SQLite (Local)
                                           └──► Redis (Channel Layer & Cache) / InMemory (Local)
```

## 2. Backend Apps (`backend/apps/`)

| App | Responsibility |
| --- | --- |
| `accounts` | Custom UUID `User` model (`email` login identifier), JWT registration/login/refresh/logout (token blacklisting), profile editing, avatar Pillow validation, presence state, user search. |
| `contacts` | `UserBlock` model, block/unblock REST endpoints, and `is_blocked_between` enforcement across search, direct chat creation, and messaging. |
| `conversations` | `Conversation` (`direct` with deterministic `direct_key`, `group` with roles `owner`/`admin`/`member`), `ConversationParticipant` (`is_muted`, `is_archived`, `is_pinned`, `last_read_at`). |
| `messaging` | `Message`, `MessageReaction`, `MessageReceipt`, attachment validator (Pillow image verification + safe document extensions), secure `MessageAttachmentDownloadView`, and `ChatConsumer` WebSocket consumer. |
| `notifications` | `Notification` model (`message`, `group_invite`, `mention`, `system`) + real-time push over `user_<user_id>` Channels group. |

## 3. WebSocket Protocol (`/ws/chat/`)

1. Handshake authenticates via `JWTAuthMiddleware` (`?token=<access_jwt>` or `Authorization: Bearer <access_jwt>`). Unauthenticated connections are closed with code `4001`.
2. On connect, `ChatConsumer` joins `user_<user_id>` and all `conv_<conversation_id>` groups, marks user `is_online=True`, confirms pending deliveries, and emits `connection.ready` + `presence.update`.
3. Supported client frames:
   - `message.send`: `{ type: "message.send", conversation_id, content, reply_to }`
   - `typing.start` / `typing.stop`: `{ type, conversation_id }`
   - `message.read`: `{ type: "message.read", conversation_id }`
   - `conversation.join`: `{ type: "conversation.join", conversation_id }`
   - `ping` -> `pong`
4. Server broadcast frames: `message.new`, `message.updated`, `message.deleted`, `message.reaction`, `typing.update`, `presence.update`, `message.delivered`, `message.read_receipt`, `notification.new`, `conversation.updated`.
