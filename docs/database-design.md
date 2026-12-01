# Campus Connect — Database Design

Each business microservice owns a dedicated MySQL 8 database schema with no cross-schema foreign keys. Cross-service identifiers are stored as `CHAR(36)` UUID references and resolved via REST APIs.

---

## 1. `user_db` (User Service)

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | `CHAR(36)` PK | UUID |
| `name` | `VARCHAR(100)` | Not null |
| `email` | `VARCHAR(150)` | Unique, lowercase, not null |
| `password_hash` | `VARCHAR(255)` | BCrypt hash |
| `department` | `VARCHAR(100)` | Department name |
| `semester` | `INT` | `1..12` |
| `global_role` | `VARCHAR(20)` | `STUDENT` or `ADMIN` |
| `created_at` | `TIMESTAMP` | Creation timestamp |
| `updated_at` | `TIMESTAMP` | Update timestamp |

---

## 2. `club_db` (Club Service)

### `clubs`
| Column | Type | Notes |
|---|---|---|
| `id` | `CHAR(36)` PK | UUID |
| `name` | `VARCHAR(120)` | Not null |
| `description` | `VARCHAR(2000)` | Not null |
| `category` | `VARCHAR(80)` | Not null |
| `contact_email` | `VARCHAR(150)` | Optional |
| `status` | `VARCHAR(20)` | `PENDING`, `APPROVED`, `REJECTED` |
| `created_by_user_id` | `CHAR(36)` | Reference to `user_db.users.id` |
| `created_at` / `updated_at` | `TIMESTAMP` | Audit timestamps |

### `club_memberships`
| Column | Type | Notes |
|---|---|---|
| `id` | `CHAR(36)` PK | UUID |
| `club_id` | `CHAR(36)` | Indexed club reference |
| `user_id` | `CHAR(36)` | Reference to `user_db.users.id` |
| `club_role` | `VARCHAR(20)` | `MEMBER` or `COORDINATOR` |
| `status` | `VARCHAR(20)` | `PENDING`, `APPROVED`, `REJECTED` |
| `requested_at` / `updated_at` | `TIMESTAMP` | Audit timestamps |
- Unique constraint: `(club_id, user_id)`

### `club_positions` & `position_applications`
- `club_positions`: club role openings (`OPEN` / `CLOSED`).
- `position_applications`: private student applications (`PENDING` / `APPROVED` / `REJECTED`) with unique `(position_id, user_id)`.

---

## 3. `event_db` (Event Service)

### `club_events`
| Column | Type | Notes |
|---|---|---|
| `id` | `CHAR(36)` PK | UUID |
| `club_id` | `CHAR(36)` | Reference to `club_db.clubs.id` |
| `title` | `VARCHAR(160)` | Not null |
| `description` | `VARCHAR(3000)` | Not null |
| `category` | `VARCHAR(80)` | Not null |
| `location` | `VARCHAR(200)` | Venue / room |
| `starts_at` | `TIMESTAMP` | Event start time |
| `ends_at` | `TIMESTAMP` | Event end time |
| `registration_deadline` | `TIMESTAMP` | Registration cutoff before `starts_at` |
| `capacity` | `INT` | Max seats (`>= 1`) |
| `registered_count` | `INT` | Atomically updated reserved seats |
| `status` | `VARCHAR(20)` | `DRAFT`, `PENDING`, `PUBLISHED`, `REJECTED`, `CANCELLED`, `COMPLETED` |
| `created_by_user_id` | `CHAR(36)` | Reference to `user_db.users.id` |
| `created_at` / `updated_at` | `TIMESTAMP` | Audit timestamps |

---

## 4. `registration_db` (Registration Service)

### `registrations`
| Column | Type | Notes |
|---|---|---|
| `id` | `CHAR(36)` PK | UUID |
| `event_id` | `CHAR(36)` | Reference to `event_db.club_events.id` |
| `user_id` | `CHAR(36)` | Reference to `user_db.users.id` |
| `status` | `VARCHAR(20)` | `CONFIRMED` or `CANCELLED` |
| `registered_at` | `TIMESTAMP` | Confirmation timestamp |
| `cancelled_at` | `TIMESTAMP` | Nullable cancellation timestamp |
- Unique constraint: `(event_id, user_id)`
