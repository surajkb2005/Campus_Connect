# Campus Connect — Presentation & Demo Guide

## Slide Outline

### Slide 1 — Title
- **Campus Connect:** A Microservices-Based College Club & Event Management Platform
- **Team:** Suraj Krishna Banavalikar, Yash Ingale
- **Stack:** Java 21 · Spring Boot · Spring Cloud Gateway · MySQL · React + Vite · Docker Compose

### Slide 2 — Problem & Solution
- **Problem:** College clubs and events are fragmented across WhatsApp groups, posters, and Google Forms; coordinators track participants manually; students miss deadlines.
- **Solution:** One central platform where students discover clubs/events and register in seconds, coordinators manage memberships/events/participants, and admins approve clubs and events.

### Slide 3 — Microservices Architecture
- **1 API Gateway (`:8080`):** Single entry point, path routing, CORS.
- **4 Independent Business Services (each owns its MySQL schema):**
  - `user-service` (`:8081` → `user_db`)
  - `club-service` (`:8082` → `club_db`)
  - `event-service` (`:8083` → `event_db`)
  - `registration-service` (`:8084` → `registration_db`)
- **Frontend (`:5173`):** Single role-aware React + Vite SPA.

### Slide 4 — Security & Data Ownership
- BCrypt password hashing; self-registration enforces `STUDENT` role (`ADMIN` seeded via `ADMIN_EMAIL`/`ADMIN_PASSWORD`).
- Stateless HS256 JWT validated independently by every microservice.
- Per-club coordinator roles live in `club_db` and are verified via internal REST checks.
- Internal endpoints (`/internal/**`) are excluded from the Gateway and guarded by `X-Internal-Secret`.

### Slide 5 — Inter-Service Workflows & Consistency
- **Event Creation:** `EventService` verifies coordinator status via `ClubService` before creating a `DRAFT`.
- **Seat Reservation & Compensation:** `RegistrationService` calls `EventService` (`reserve-seat`) which performs an atomic capacity check (`registered_count < capacity`). If saving the registration fails, `RegistrationService` compensates by calling `release-seat`.

### Slide 6 — Testing & Verification
- **27 automated tests** across all 5 Spring Boot services (`UserServiceTest`, `ClubServiceTest`, `PositionServiceTest`, `EventServiceTest`, `RegistrationServiceTest`, plus Spring context & JPA checks).
- Interactive OpenAPI / Swagger UI enabled on `:8081`–`:8084` (`/swagger-ui/index.html`).

---

## Live Demonstration Script

1. Open `http://localhost:5173/` and show the public landing page, **Explore Clubs**, and **Club Events** pages.
2. Register two student accounts (Coordinator candidate + Participant student).
3. Sign in as **Admin** (configured via `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
4. As the first student, submit a club creation request (`/clubs/new`).
5. As Admin (`/admin/clubs`), approve the club and assign the student as initial coordinator.
6. Sign in as the second student, open the club, and click **Request to join**.
7. Sign in as the **Coordinator** (`/clubs/:clubId/manage`), approve the membership request, create a **Draft** event with capacity `1` (or `30`), and click **Submit for approval**.
8. Sign in as **Admin** (`/admin/events`) and click **Approve & publish**.
9. Sign in as the second student (`/events/:eventId`) and click **Register for event**; show it in **My registrations** (`/my-registrations`).
10. Sign in as the **Coordinator**, open the event details page, and show the live **Registered participants** table.
11. Demonstrate duplicate registration (`409`) and full-capacity rejection (`409`), then cancel registration and show the released seat count.
