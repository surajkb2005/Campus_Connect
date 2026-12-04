# Campus Connect — API Contracts

All public client requests go through the **API Gateway** at `http://localhost:8080`.
Protected endpoints require `Authorization: Bearer <jwt>`.
Swagger UI is available directly on each service at `http://localhost:<port>/swagger-ui/index.html`.

---

## User Service (`:8081`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a student account (always `STUDENT`) |
| `POST` | `/api/auth/login` | Public | Authenticate and obtain JWT |
| `GET` | `/api/users/me` | Authenticated | Fetch authenticated user's profile |
| `PUT` | `/api/users/me` | Authenticated | Update name, department, semester |
| `GET` | `/api/users?q=` | `ADMIN` | Search/list users for coordinator assignment |
| `GET` | `/internal/users/{id}` | Internal (`X-Internal-Secret`) | Fetch user summary for other services |

---

## Club Service (`:8082`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/clubs` | `STUDENT` | Submit a new club request (`PENDING`) |
| `GET` | `/api/clubs` | Public | List approved clubs |
| `GET` | `/api/clubs/{clubId}` | Public | View approved club details & coordinator |
| `GET` | `/api/clubs/pending` | `ADMIN` | List pending club requests |
| `GET` | `/api/clubs/admin?status=` | `ADMIN` | List all clubs (optional status filter) |
| `PATCH` | `/api/clubs/{clubId}/approval` | `ADMIN` | Approve (with `coordinatorUserId`) or reject club |
| `PUT` | `/api/clubs/{clubId}` | Club Coordinator | Update club details |
| `POST` | `/api/clubs/{clubId}/join` | `STUDENT` | Request club membership |
| `GET` | `/api/clubs/memberships/me` | Authenticated | View own club memberships |
| `GET` | `/api/clubs/{clubId}/membership-requests` | Club Coordinator | View pending join requests |
| `PATCH` | `/api/clubs/{clubId}/memberships/{membershipId}` | Club Coordinator | Approve/reject join request |
| `GET` | `/api/clubs/{clubId}/members` | Coordinator / `ADMIN` | List approved members |
| `GET` | `/api/clubs/{clubId}/positions` | Approved Club Member / `ADMIN` | List open positions for a club you belong to |
| `POST` | `/api/clubs/{clubId}/positions` | Club Coordinator | Create open position |
| `PATCH` | `/api/clubs/{clubId}/positions/{positionId}` | Club Coordinator | Close/reopen position |
| `POST` | `/api/clubs/{clubId}/positions/{positionId}/applications` | Approved Club Member (`STUDENT`) | Submit private position application |
| `GET` | `/api/clubs/{clubId}/positions/{positionId}/applications` | Coordinator / `ADMIN` | Review applications |
| `PATCH` | `/api/clubs/{clubId}/positions/{positionId}/applications/{applicationId}` | Club Coordinator | Approve/reject position application |
| `GET` | `/api/position-applications/open` | `STUDENT` | List open positions across clubs where membership is `APPROVED` |
| `GET` | `/api/position-applications/me` | `STUDENT` | View own position applications (for approved clubs) |
| `GET` | `/internal/clubs/{clubId}/coordinators/{userId}/check` | Authenticated | Verify coordinator access for `userId` |

---

## Event Service (`:8083`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/events` | Public | List upcoming `PUBLISHED` events (`q`, `category`, `clubId`, `from`, `to`) |
| `GET` | `/api/events/{eventId}` | Public (`PUBLISHED`) / Coordinator & `ADMIN` (any) | Get single event details |
| `GET` | `/api/events/admin?status=` | `ADMIN` | List all events across statuses |
| `GET` | `/api/clubs/{clubId}/events` | Public | List upcoming `PUBLISHED` events for a club |
| `GET` | `/api/clubs/{clubId}/events/manage` | Coordinator / `ADMIN` | List all events for a club |
| `POST` | `/api/events` & `/api/clubs/{clubId}/events` | Club Coordinator | Create event (`DRAFT`) |
| `PUT` | `/api/events/{eventId}` & `/api/clubs/{clubId}/events/{eventId}` | Club Coordinator | Edit `DRAFT` or `REJECTED` event |
| `POST` | `/api/events/{eventId}/submit` & `/api/clubs/{clubId}/events/{eventId}/submit` | Club Coordinator | Submit event for admin approval (`PENDING`) |
| `PATCH` | `/api/events/{eventId}/approval` | `ADMIN` | Approve (`PUBLISHED`) or reject (`REJECTED`) event |
| `PATCH` | `/api/events/{eventId}/cancel` & `DELETE /api/clubs/{clubId}/events/{eventId}` | Coordinator / `ADMIN` | Cancel event (`CANCELLED`) |
| `GET` | `/internal/events/{eventId}` | Internal (`X-Internal-Secret`) | Fetch event snapshot |
| `POST` | `/internal/events/{eventId}/reserve-seat` | Internal (`X-Internal-Secret`) | Atomically increment `registered_count` |
| `POST` | `/internal/events/{eventId}/release-seat` | Internal (`X-Internal-Secret`) | Atomically decrement `registered_count` |

---

## Registration Service (`:8084`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/registrations/events/{eventId}` | `STUDENT` | Register for a published event (reserves seat) |
| `DELETE` | `/api/registrations/events/{eventId}` | `STUDENT` | Cancel registration before start time (releases seat) |
| `GET` | `/api/registrations/me` | `STUDENT` | View own registrations with event summaries |
| `GET` | `/api/registrations/events/{eventId}` | Coordinator / `ADMIN` | View confirmed participants with user details |
