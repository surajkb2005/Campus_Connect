# Campus Connect

## A Microservices-Based College Club and Event Management Platform

> **Project type:** College mini-project / academic project  
> **Team size:** 2 developers  
> **MVP architecture:** 4 Spring Boot microservices + 1 API Gateway + React frontend  
> **Deployment target:** One laptop, college server, or a small VPS using Docker Compose

---

## 1. Project Overview

**Campus Connect** is a centralized web platform that helps college students discover campus clubs and events, request club membership, register for events, and manage their participation. Club coordinators can manage their clubs and publish events, while college administrators can approve clubs and events.

The application will be developed using a microservices architecture. Each business service will be a separate Spring Boot application with its own database/schema and REST APIs. A Spring Cloud API Gateway will provide one entry point for the React frontend.

### One-line description

A unified platform for students, clubs, and college administrators to manage campus activities and event participation.

### Problem statement

College event information is often scattered across WhatsApp groups, Instagram pages, posters, and individual Google Forms. Clubs may manage registrations manually, and students may miss events or struggle to find information about campus clubs. Organizers also need a simple way to manage participants and monitor registrations.

Campus Connect addresses these problems through one central platform.

### Proposed solution

The platform will allow:

- Students to browse approved clubs and published events.
- Students to request membership in clubs.
- Students to register for events and view their registrations.
- Club coordinators to manage club information, membership requests, and events.
- College administrators to approve clubs and events.
- Organizers to view the list of registered participants.

---

## 2. Project Goals

The MVP should demonstrate both a useful campus application and the fundamentals of microservices.

1. Build a working platform that students and clubs could realistically use.
2. Implement at least three independently runnable Spring Boot microservices. The proposed MVP uses four.
3. Use REST APIs for communication between services.
4. Give each service ownership of its own data.
5. Implement authentication and role-based authorization.
6. Route frontend API requests through a single API Gateway.
7. Containerize the application and run it using Docker Compose.
8. Keep the infrastructure small enough for two students to build, test, and demonstrate.

---

## 3. Users and Roles

The MVP has three user types.

### 3.1 Student

A student can:

- Register and log in.
- View their profile.
- Browse approved clubs.
- Request to join a club.
- Browse published events.
- Search or filter events by title, category, club, and date.
- Register for an event.
- Cancel a registration before the permitted cutoff.
- View their upcoming and previous registrations.

### 3.2 Club Coordinator

A coordinator is a student who has been assigned coordinator permission for a particular club. Coordinator permissions should be associated with a club membership, rather than allowing any student to select the coordinator role during registration.

A coordinator can:

- View and update their own club's information.
- View membership requests for their club.
- Approve or reject membership requests.
- Create and edit events for their club.
- Submit events for administrator approval.
- View participants registered for their club's events.

### 3.3 College Administrator

An administrator can:

- View the platform overview.
- Approve or reject new club requests.
- Assign the initial coordinator when approving a club.
- Review and approve or reject submitted events.
- View all clubs and published events.
- Manage basic platform records when required.

**MVP role rule:** Student accounts are created with the `STUDENT` role. Admin accounts are created through a controlled seed process or manually by the project team. A student must never be able to make themselves an administrator by submitting a role value during registration.

---

## 4. MVP Feature Scope

The following features form the first usable release. Complete these before adding optional features.

### 4.1 Authentication and profiles

- Student registration using name, college email, password, department, and semester.
- Login and logout on the frontend.
- Password hashing using BCrypt.
- JWT access token generation and validation.
- Profile endpoint and profile page.
- Role-aware page and API access for Student, Club Coordinator, and Admin.

### 4.2 Club management

- Submit a new club for approval.
- List approved clubs.
- View club details: name, description, category, contact details, and coordinator.
- Admin approves or rejects a club.
- Student requests to join an approved club.
- Coordinator approves or rejects membership requests.
- View a club's members.

### 4.3 Event management

- Coordinator creates an event for a club.
- Event fields: title, description, category, venue, start time, end time, registration deadline, and capacity.
- Event begins in `DRAFT` status.
- Coordinator submits the event for approval.
- Admin approves or rejects the event.
- Only approved/published events appear in the student event catalogue.
- Coordinator can edit a draft or a rejected event and resubmit it.
- Admin or authorized coordinator can cancel an event.

### 4.4 Event registration

- Student registers for a published event while registration is open.
- A student cannot register for the same event more than once.
- Registration is rejected when the event is full or registration has closed.
- Student can view their registrations.
- Student can cancel a registration before the cancellation cutoff.
- Coordinator can view the participant list for their event.

### 4.5 Basic admin and coordinator dashboards

- Admin dashboard: pending club approvals, pending event approvals, total clubs, total published events.
- Coordinator dashboard: club information, pending membership requests, upcoming events, participant counts.
- Student dashboard: upcoming events, joined clubs, and my registrations.

### 4.6 Explicitly out of scope for the first MVP

To keep the project manageable, do **not** implement these in the first release:

- Online payments or paid ticketing.
- Real-time chat.
- Native Android/iOS applications.
- Kafka, RabbitMQ, or other message brokers.
- Kubernetes or service mesh.
- Eureka/service discovery.
- Redis caching.
- Complex recommendation or AI features.
- Automated certificate generation.
- Email/SMS/push notification infrastructure.
- QR attendance scanning (keep as a future enhancement).

A simple success/error message in the web interface is enough for the MVP. A separate Notification Service can be added later if time permits.

---

## 5. Proposed Microservices Architecture

The MVP uses **four business microservices**. The API Gateway is an infrastructure component and is not counted as one of the four business microservices.

### Architecture at a glance

```mermaid
flowchart TD
    STUDENT[Student / Coordinator / Admin]
    FE[React + Vite Frontend]
    GW[Spring Cloud API Gateway]

    US[User Service]
    CS[Club Service]
    ES[Event Service]
    RS[Registration Service]

    UDB[(user_db)]
    CDB[(club_db)]
    EDB[(event_db)]
    RDB[(registration_db)]

    STUDENT --> FE
    FE --> GW
    GW --> US
    GW --> CS
    GW --> ES
    GW --> RS

    ES <-->|Coordinator / club validation| CS
    RS <-->|Event lookup and seat reservation| ES

    US --> UDB
    CS --> CDB
    ES --> EDB
    RS --> RDB
```

### Service responsibilities

| Service | Main responsibility | Own database | Suggested port |
|---|---|---|---:|
| User Service | Registration, login, profile, identity, global roles, JWT | `user_db` | 8081 |
| Club Service | Club requests, club approvals, membership, coordinator assignment | `club_db` | 8082 |
| Event Service | Event creation, event approval, publishing, event details and capacity | `event_db` | 8083 |
| Registration Service | Event registrations, cancellations and participant lists | `registration_db` | 8084 |
| API Gateway | Routes frontend API requests to the correct service | None | 8080 |

Each service should be runnable independently. Each service owns its data and exposes APIs to other services when information is needed.

### 5.1 User Service

**Purpose:** Manage user identity and authentication.

Responsibilities:

- Register student accounts.
- Authenticate users.
- Hash and verify passwords.
- Issue JWT access tokens.
- Return the authenticated user's profile.
- Maintain global roles such as `STUDENT` and `ADMIN`.

Suggested tables:

**`users`**

| Column | Description |
|---|---|
| `id` | Primary key; UUID recommended |
| `name` | Student's name |
| `email` | Unique college email |
| `password_hash` | BCrypt password hash |
| `department` | Department or branch |
| `semester` | Current semester |
| `global_role` | `STUDENT` or `ADMIN` |
| `created_at` | Account creation time |
| `updated_at` | Last update time |

Suggested endpoints:

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a student | Public |
| POST | `/api/auth/login` | Authenticate and receive JWT | Public |
| GET | `/api/users/me` | Get the logged-in user's profile | Authenticated |
| PUT | `/api/users/me` | Update own profile | Authenticated |
| GET | `/internal/users/{id}` | Get basic user details for trusted service use | Internal |

Implementation notes:

- Use Spring Security and BCrypt.
- Include user ID and global role in the JWT claims.
- Use a configurable JWT signing secret supplied through an environment variable; never commit it to Git.
- Use a reasonable token expiry.
- Do not accept `ADMIN` as a self-selected role during student registration.

### 5.2 Club Service

**Purpose:** Manage clubs, membership requests, and club-level permissions.

Responsibilities:

- Allow a student to submit a club creation request.
- Allow admins to approve or reject club requests.
- Store approved clubs and their descriptions.
- Allow students to request membership in a club.
- Allow a club coordinator to approve or reject membership requests.
- Track which user is a coordinator for which club.

Suggested tables:

**`clubs`**

| Column | Description |
|---|---|
| `id` | Club ID; UUID recommended |
| `name` | Club name |
| `description` | Club description |
| `category` | Technical, cultural, sports, etc. |
| `status` | `PENDING`, `APPROVED`, `REJECTED` |
| `created_by_user_id` | User ID from User Service; not a cross-database foreign key |
| `created_at` | Creation time |

**`club_memberships`**

| Column | Description |
|---|---|
| `id` | Membership ID |
| `club_id` | Club ID in this service's database |
| `user_id` | User ID from User Service |
| `club_role` | `MEMBER` or `COORDINATOR` |
| `status` | `PENDING`, `APPROVED`, `REJECTED` |
| `requested_at` | Request time |
| `updated_at` | Last status update |

Add a unique constraint on `(club_id, user_id)` so that one user cannot create duplicate membership requests for the same club.

Suggested endpoints:

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/clubs` | Submit a club request | Student |
| GET | `/api/clubs` | List approved clubs | Public/authenticated |
| GET | `/api/clubs/{clubId}` | View club details | Public/authenticated |
| POST | `/api/clubs/{clubId}/join` | Request membership | Student |
| GET | `/api/clubs/{clubId}/membership-requests` | View pending requests | That club's coordinator |
| PATCH | `/api/clubs/{clubId}/memberships/{membershipId}` | Approve/reject a request | That club's coordinator |
| PATCH | `/api/clubs/{clubId}/approval` | Approve/reject a club | Admin |
| GET | `/api/clubs/{clubId}/members` | List approved members | Coordinator/Admin |
| GET | `/internal/clubs/{clubId}/coordinators/{userId}/check` | Verify coordinator permission | Internal service call |

Implementation notes:

- Club-level coordinator permissions belong to Club Service, not to a user-selected global role.
- Only an admin can approve a new club and assign its initial coordinator.
- A coordinator can manage only the club to which they are assigned.

### 5.3 Event Service

**Purpose:** Manage campus events and the event approval lifecycle.

Responsibilities:

- Create events for approved clubs.
- Verify that the requesting user is a coordinator of the selected club.
- Submit events for admin approval.
- Approve or reject events.
- Publish approved events for students to discover.
- Store event schedule, venue, capacity, and registration deadline.
- Maintain the event's registered-seat count for capacity checks.

Suggested table:

**`events`**

| Column | Description |
|---|---|
| `id` | Event ID; UUID recommended |
| `club_id` | Club ID from Club Service |
| `title` | Event title |
| `description` | Event details |
| `category` | Workshop, hackathon, cultural, etc. |
| `venue` | Venue or room |
| `start_time` | Event start date/time |
| `end_time` | Event end date/time |
| `registration_deadline` | Last time to register |
| `capacity` | Maximum number of participants |
| `registered_count` | Current reserved registrations |
| `status` | `DRAFT`, `PENDING`, `PUBLISHED`, `REJECTED`, `CANCELLED`, `COMPLETED` |
| `created_by_user_id` | Coordinator's User Service ID |
| `created_at` | Creation time |

Suggested endpoints:

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/events` | Create an event | Club coordinator |
| GET | `/api/events` | List published events, with filters | Public/authenticated |
| GET | `/api/events/{eventId}` | Get event details | Public/authenticated |
| PUT | `/api/events/{eventId}` | Edit an eligible event | Owning club coordinator |
| POST | `/api/events/{eventId}/submit` | Submit event for approval | Owning club coordinator |
| PATCH | `/api/events/{eventId}/approval` | Approve/reject event | Admin |
| PATCH | `/api/events/{eventId}/cancel` | Cancel event | Admin/authorized coordinator |
| GET | `/api/clubs/{clubId}/events` | List a club's events | Public/authenticated |
| POST | `/internal/events/{eventId}/reserve-seat` | Atomically reserve one seat | Internal service call |
| POST | `/internal/events/{eventId}/release-seat` | Release a previously reserved seat | Internal service call |

Implementation notes:

- Before creating an event, Event Service calls Club Service to verify that the user is a coordinator of the specified club.
- Only `PUBLISHED` events should appear in the public event list.
- Validate that the end time is after the start time and the registration deadline is before the event starts.
- Keep a database-level capacity check. The `reserve-seat` operation should atomically increment `registered_count` only when the event is published, registration is still open, and `registered_count < capacity`.
- The internal reserve/release endpoints must not be exposed as public user operations. Restrict them to internal service calls and validate their authorization.

### 5.4 Registration Service

**Purpose:** Handle student participation in events.

Responsibilities:

- Register a student for an event.
- Prevent duplicate registrations.
- Prevent registration when an event is full, unpublished, or closed.
- Allow cancellation within the cancellation policy.
- Show a student's registrations.
- Provide participant lists to the owning club coordinator.

Suggested table:

**`registrations`**

| Column | Description |
|---|---|
| `id` | Registration ID; UUID recommended |
| `event_id` | Event ID from Event Service |
| `user_id` | User ID from User Service |
| `status` | `CONFIRMED` or `CANCELLED` |
| `registered_at` | Registration time |
| `cancelled_at` | Cancellation time, nullable |

Add a unique constraint on `(event_id, user_id)` to prevent duplicate registration records. If re-registration after cancellation is permitted, update the existing record back to `CONFIRMED` instead of inserting another row.

Suggested endpoints:

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/registrations/events/{eventId}` | Register for an event | Student |
| DELETE | `/api/registrations/events/{eventId}` | Cancel registration | Own registration |
| GET | `/api/registrations/me` | View own registrations | Student |
| GET | `/api/registrations/events/{eventId}` | View event participants | Owning club coordinator/Admin |

Implementation notes:

1. Registration Service receives the authenticated user's ID from the validated JWT.
2. It checks whether the user already has an active registration.
3. It calls Event Service to verify the event and atomically reserve a seat.
4. It saves the registration in `registration_db`.
5. If saving the registration fails after a seat was reserved, it calls the Event Service release endpoint to compensate for the reservation.
6. Cancellation updates the registration and releases the seat through Event Service.

This is a small, understandable example of handling a workflow across services without a distributed database transaction. For the academic MVP, document the compensation behavior and test failure cases. A production system would need stronger retry and reconciliation handling for network failures between the two services.

---

## 6. Main User Workflows

### Workflow A: Student registration and login

1. Student opens Campus Connect.
2. Student creates an account using their college email.
3. User Service validates the input, hashes the password, and saves the account.
4. Student logs in.
5. User Service validates credentials and returns a JWT.
6. Frontend stores the token safely for the session and sends it in the `Authorization: Bearer <token>` header for protected requests.
7. User can access student pages.

### Workflow B: Club creation and approval

1. Student submits a club creation request.
2. Club Service saves the club with `PENDING` status.
3. Admin opens the pending club list.
4. Admin approves or rejects the request.
5. When approving, admin assigns an initial coordinator.
6. The club appears in the public club directory.

### Workflow C: Student joins a club

1. Student opens an approved club page.
2. Student clicks **Request to Join**.
3. Club Service creates a `PENDING` membership record.
4. The club coordinator views pending membership requests.
5. Coordinator approves or rejects the request.
6. Student sees the updated membership status in the club page or dashboard.

### Workflow D: Club publishes an event

1. Coordinator opens their club dashboard.
2. Coordinator creates an event with venue, date, time, registration deadline, and capacity.
3. Event Service verifies the coordinator through Club Service.
4. Event is saved as `DRAFT`.
5. Coordinator submits it for approval; status becomes `PENDING`.
6. Admin reviews the event and approves or rejects it.
7. An approved event becomes `PUBLISHED` and appears in the student event catalogue.

### Workflow E: Student registers for an event

1. Student opens a published event.
2. Student clicks **Register**.
3. Registration Service checks for an existing active registration.
4. Registration Service asks Event Service to reserve a seat.
5. Event Service atomically checks availability and reserves one seat.
6. Registration Service saves a `CONFIRMED` registration.
7. Student sees a confirmation and the event in **My Registrations**.

### Workflow F: Coordinator views participants

1. Coordinator opens an event they own.
2. Registration Service returns registered participants for that event.
3. The request is authorized by checking that the user is the event's club coordinator or an administrator.

---

## 7. Frontend Pages

Build one React application with role-aware navigation. Do not create separate frontend applications for each role.

### Public pages

- Landing page with project name and short description.
- Login page.
- Student registration page.
- Explore Clubs page.
- Club Details page.
- Explore Events page.
- Event Details page.

### Student pages

- Student Dashboard.
- My Profile.
- My Clubs / Membership Requests.
- My Registrations.

### Club coordinator pages

- Club Dashboard.
- Edit Club Details.
- Membership Requests.
- Create Event.
- Manage My Events.
- Event Participants.

### Admin pages

- Admin Dashboard.
- Pending Club Approvals.
- Pending Event Approvals.
- All Clubs.
- All Events.

### UI design guidance

- Use a consistent header, sidebar, typography, and spacing system.
- Use clear status labels: Pending, Approved, Rejected, Published, Cancelled.
- Show helpful empty states, validation errors, and success messages.
- Make the event list work on mobile as well as desktop.
- Prioritize a clean and usable interface over animations.

---

## 8. Technology Stack and Tools

Use tools that are sufficient for the MVP. Avoid adding infrastructure that does not contribute to a working feature.

### Backend

| Tool | Purpose |
|---|---|
| Java 21 | Backend programming language |
| Spring Boot | Build each REST microservice |
| Spring Web | REST controllers and HTTP APIs |
| Spring Data JPA | Database access |
| Hibernate | ORM implementation |
| Spring Security | Authentication and authorization |
| JWT library | Create and validate access tokens |
| Spring Cloud Gateway | Single API entry point and request routing |
| OpenFeign or WebClient | REST communication between services |
| Maven | Dependency and build management |
| Bean Validation | Validate request bodies and fields |

Choose mutually compatible Spring Boot and Spring Cloud versions when creating the projects. Keep the same Java and dependency versions across the team.

### Frontend

| Tool | Purpose |
|---|---|
| React | Build the web interface |
| Vite | Frontend development and build tool |
| JavaScript or TypeScript | Frontend programming language; TypeScript is recommended if both developers are comfortable with it |
| Tailwind CSS | Consistent styling and responsive layouts |
| React Router | Page navigation |
| Axios or Fetch API | Call the API Gateway |

### Database and API tools

| Tool | Purpose |
|---|---|
| MySQL | Persistent relational data |
| MySQL Workbench or DBeaver | Inspect databases and execute SQL |
| Postman | Test REST APIs and service-to-service workflows |
| Springdoc OpenAPI / Swagger UI | Generate and inspect API documentation |

### DevOps and collaboration

| Tool | Purpose |
|---|---|
| Git | Version control |
| GitHub | Remote repository, branches, pull requests, issue tracking |
| Docker | Package each service into a container |
| Docker Compose | Run frontend, gateway, services, and database together |
| IntelliJ IDEA Community or VS Code | Backend development |
| VS Code | Frontend development |
| draw.io / diagrams.net | Architecture and database diagrams |

### Testing tools

| Tool | Purpose |
|---|---|
| JUnit 5 | Backend unit and integration tests |
| Mockito | Mock service dependencies in unit tests |
| Postman | Manual API and end-to-end workflow testing |
| Browser developer tools | Frontend and network debugging |

### Tools deliberately not required for the MVP

- Kubernetes
- Kafka or RabbitMQ
- Eureka
- Redis
- Config Server
- Distributed tracing stack
- Multiple cloud servers

These can be discussed as future improvements, but are not necessary to demonstrate the core microservices architecture.

---

## 9. API Gateway Design

The React frontend should call the Gateway rather than calling each microservice directly.

Example routes:

| Public route prefix | Destination |
|---|---|
| `/api/auth/**` | User Service |
| `/api/users/**` | User Service |
| `/api/clubs/**` | Club Service |
| `/api/events/**` | Event Service |
| `/api/registrations/**` | Registration Service |

Example local development URLs:

- Frontend: `http://localhost:5173`
- API Gateway: `http://localhost:8080`
- User Service: `http://localhost:8081`
- Club Service: `http://localhost:8082`
- Event Service: `http://localhost:8083`
- Registration Service: `http://localhost:8084`

The frontend should use one environment variable such as `VITE_API_BASE_URL=http://localhost:8080` during local development. In production, it should use the deployed Gateway URL or the same origin through Nginx.

**Important:** A Gateway is a routing layer, not a replacement for authorization. Protected microservices must validate JWTs and enforce their own business permissions. Internal service endpoints should be restricted to internal traffic and authenticated appropriately.

---

## 10. Database and Data Ownership Rules

Use one MySQL server/container for an easy deployment, but create a separate database for each service:

- `user_db`
- `club_db`
- `event_db`
- `registration_db`

Rules:

1. User Service is the only service that writes to `user_db`.
2. Club Service is the only service that writes to `club_db`.
3. Event Service is the only service that writes to `event_db`.
4. Registration Service is the only service that writes to `registration_db`.
5. Do not create cross-service foreign keys.
6. Store IDs from other services as reference values, and use APIs to retrieve details when required.
7. Never let one service directly query another service's tables.

Use UUIDs for entity IDs to make IDs independent across services. If the team prefers numeric IDs for simplicity, that is also acceptable for a college MVP, provided IDs are handled consistently.

---

## 11. Security Requirements

Security should be included from the start rather than added only at the end.

- Hash passwords using BCrypt. Never store plaintext passwords.
- Use JWT authentication for protected API endpoints.
- Validate tokens on protected service endpoints.
- Enforce role and ownership checks on the backend, not only in React.
- Students can edit only their own profiles and cancel only their own registrations.
- Coordinators can manage only their assigned clubs and their clubs' events.
- Only admins can approve clubs and events.
- Validate all user input on the backend.
- Keep database credentials and JWT secrets in environment variables.
- Do not commit `.env` files, secrets, passwords, or production database credentials to GitHub.
- Use HTTPS when deployed outside a trusted local development environment.

For the MVP, JWT signing can use a shared secret injected into the services through environment variables. Keep the secret identical across services that validate the same tokens, and never hardcode it in source code.

---

## 12. Inter-Service Communication

Use simple synchronous REST communication for the MVP.

| Calling service | Called service | Reason |
|---|---|---|
| Event Service | Club Service | Verify that a user coordinates a club |
| Registration Service | Event Service | Check event status and reserve/release a seat |
| API Gateway | All services | Route incoming frontend requests |

Use WebClient or OpenFeign for service-to-service calls. Configure base URLs using environment variables or Spring configuration so local and Docker URLs can differ.

### Example service call

When a coordinator creates an event:

1. Event Service receives the request and the coordinator's JWT.
2. Event Service extracts the user ID from the validated token.
3. Event Service calls Club Service's internal coordinator-check endpoint.
4. Club Service checks its own membership data.
5. If the user is a coordinator of that club, Event Service creates the draft event.
6. Otherwise, Event Service returns `403 Forbidden`.

### Failure handling

- Add connection and response timeouts to service-to-service HTTP clients.
- Return a clear error when a required service is unavailable.
- Do not silently assume a coordinator or event is valid when the verification service cannot be reached.
- Log the service name, request path, and error details, but never log passwords or JWT secrets.

---

## 13. Two-Person Team Plan

Split ownership by service boundaries to reduce merge conflicts. Both developers should agree on API contracts and database fields before implementing integrations.

### Developer 1 — Identity and Club Management

**Backend ownership:**

- User Service.
- Club Service.
- Registration/login APIs and JWT.
- Club creation and approval APIs.
- Membership request and coordinator APIs.
- OpenAPI documentation for owned services.

**Frontend ownership:**

- Login and student registration pages.
- Profile page.
- Explore Clubs and Club Details pages.
- Request-to-join flow.
- Admin club approval pages.
- Coordinator membership management pages.

### Developer 2 — Events and Participation

**Backend ownership:**

- Event Service.
- Registration Service.
- Event creation, editing, submission, and approval APIs.
- Event capacity and seat reservation logic.
- Registration and cancellation APIs.
- Participant-list APIs.
- OpenAPI documentation for owned services.

**Frontend ownership:**

- Explore Events and Event Details pages.
- Create/Edit Event pages.
- Admin event approval pages.
- Student My Registrations page.
- Coordinator event and participant pages.

### Shared responsibilities

Both developers should work together on:

- Finalizing API contracts and common DTO conventions.
- API Gateway routing and integration.
- Common React layout and navigation.
- Dockerfiles and Docker Compose.
- End-to-end testing.
- README, diagrams, screenshots, and project presentation.
- Final deployment and demonstration.

### Collaboration rules

1. Maintain one GitHub repository.
2. Create one branch per feature, for example `feature/user-auth` or `feature/event-registration`.
3. Commit small, meaningful changes.
4. Create pull requests instead of pushing large unreviewed changes to `main`.
5. Keep API paths, request bodies, response bodies, and error formats documented.
6. Agree on shared ID formats, JWT claim names, status values, and timestamps before coding.
7. Run the affected service and its tests before merging.

---

## 14. Suggested Repository Structure

```text
campus-connect/
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── context/
│   │   └── App.jsx
│   ├── package.json
│   └── Dockerfile
│
├── services/
│   ├── api-gateway/
│   ├── user-service/
│   ├── club-service/
│   ├── event-service/
│   └── registration-service/
│
├── docs/
│   ├── architecture.md
│   ├── api-contracts.md
│   ├── database-design.md
│   └── screenshots/
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

Each Spring Boot application should have its own `pom.xml`, `Dockerfile`, `application.yml`, source code, and tests.

Recommended package structure within each service:

```text
src/main/java/com/campusconnect/<service>/
├── config/
├── controller/
├── dto/
├── entity/
├── exception/
├── repository/
├── security/
├── service/
├── client/        # REST clients, if this service calls another service
└── <Service>Application.java
```

Keep controllers thin. Put business logic in service classes, database operations in repositories, and request/response models in DTOs.

---

## 15. Local Development and Deployment

### Recommended deployment model

Run the entire application on one machine using Docker Compose:

- One React frontend container.
- One API Gateway container.
- Four Spring Boot service containers.
- One MySQL container with four separate databases.

This is enough for a college demonstration and avoids the operational overhead of multiple cloud servers.

### Container network

All backend containers and MySQL should be placed on a private Docker Compose network. The frontend should send API requests to the Gateway. In deployment, expose only the frontend/reverse proxy and Gateway as required; do not expose each microservice or MySQL publicly.

Inside Docker, services must use Docker Compose service names rather than `localhost` to contact one another. For example, Event Service should call `http://club-service:8082` from inside the Compose network.

### Environment variables

Create `.env.example` with placeholders such as:

```env
MYSQL_ROOT_PASSWORD=replace_me
MYSQL_HOST=mysql
JWT_SECRET=replace_with_a_long_random_secret
USER_DB_NAME=user_db
CLUB_DB_NAME=club_db
EVENT_DB_NAME=event_db
REGISTRATION_DB_NAME=registration_db
USER_SERVICE_URL=http://user-service:8081
CLUB_SERVICE_URL=http://club-service:8082
EVENT_SERVICE_URL=http://event-service:8083
```

Use a real `.env` file locally, keep it out of Git, and provide only the placeholder `.env.example` to the repository.

### Typical Docker commands

```bash
# Build and start the full application
 docker compose up --build -d

# See running containers
 docker compose ps

# Follow logs
 docker compose logs -f

# Follow one service
 docker compose logs -f event-service

# Stop containers without deleting database data
 docker compose down

# Stop containers and delete named volumes (this deletes local database data)
 docker compose down -v
```

Use a named Docker volume for MySQL data so restarting containers does not erase the database.

### Development before Docker

Developers can run MySQL locally or through Docker and run each Spring Boot service from the IDE. Run the React frontend with Vite. Once individual services work, bring the whole application up through Docker Compose and test the integrated system.

---

## 16. Implementation Roadmap

A realistic schedule for two students is approximately four development phases. Adjust the calendar to match the college submission deadline.

### Phase 1 — Planning and project setup

- Finalize the MVP scope.
- Create the GitHub repository and branch strategy.
- Draw the architecture diagram.
- Define database tables and statuses.
- Agree on endpoint names and DTOs.
- Generate the five Spring Boot applications: Gateway and four services.
- Create the React application.
- Set up MySQL and local configuration.

**Deliverable:** All applications start locally, and the repository structure is ready.

### Phase 2 — Core backend features

Developer 1:

- Implement student registration and login.
- Implement JWT and role checks.
- Implement club creation, approval, and membership.

Developer 2:

- Implement event creation and event lifecycle.
- Implement event approval and published event listing.
- Implement event seat reservation endpoint.
- Implement student event registration and cancellation.

**Deliverable:** Backend APIs work and can be tested in Postman/Swagger.

### Phase 3 — Frontend and integration

- Implement common React layout and role-aware navigation.
- Build student, coordinator, and admin pages.
- Connect frontend to the Gateway.
- Integrate Event Service with Club Service.
- Integrate Registration Service with Event Service.
- Test complete user workflows.

**Deliverable:** A student can register, join a club, discover an event, and register for it; coordinators and admins can manage their responsibilities.

### Phase 4 — Testing, deployment, and documentation

- Add unit tests for important business logic.
- Test authorization and invalid requests.
- Test duplicate registrations and full events.
- Test service-to-service failures.
- Create Dockerfiles and Docker Compose configuration.
- Deploy to one server or demonstrate locally.
- Complete README, diagrams, screenshots, and presentation slides.

**Deliverable:** A working, documented, containerized application.

---

## 17. Testing Checklist

### User Service

- [ ] Student can register with valid details.
- [ ] Duplicate email is rejected.
- [ ] Password is stored as a hash, not plaintext.
- [ ] Login returns a valid JWT.
- [ ] Invalid credentials are rejected.
- [ ] Student cannot register as Admin.
- [ ] Protected endpoints reject missing or invalid tokens.

### Club Service

- [ ] Student can submit a club request.
- [ ] Admin can approve or reject a club.
- [ ] Unapproved clubs do not appear in the public approved-club list.
- [ ] Student can request membership.
- [ ] Duplicate membership requests are rejected or handled safely.
- [ ] Only the relevant coordinator can approve membership requests.
- [ ] A coordinator cannot manage another club.

### Event Service

- [ ] Authorized coordinator can create an event for their club.
- [ ] Non-coordinator cannot create an event for that club.
- [ ] Invalid date/time values are rejected.
- [ ] Only Admin can approve or reject an event.
- [ ] Only published events appear in the public event list.
- [ ] Events cannot be registered for after the deadline.
- [ ] Capacity cannot be exceeded by concurrent seat reservations.

### Registration Service

- [ ] Student can register for a published event.
- [ ] Duplicate registrations are prevented.
- [ ] Full event registration is rejected.
- [ ] Draft, pending, rejected, and cancelled events cannot be registered for.
- [ ] Student can view only their own registrations.
- [ ] Student cannot cancel another user's registration.
- [ ] Authorized coordinator can view their event's participants.
- [ ] Seat is released when cancellation succeeds.
- [ ] If registration persistence fails after seat reservation, the service attempts to release the seat.

### Integration and deployment

- [ ] Frontend uses the API Gateway.
- [ ] Gateway routes all expected paths correctly.
- [ ] Services use their own databases.
- [ ] One service does not directly access another service's database.
- [ ] Docker Compose starts all required containers.
- [ ] MySQL data survives a normal container restart.
- [ ] Application displays a useful error if a downstream service is unavailable.

---

## 18. Final Demonstration Script

Use one end-to-end scenario during the project demonstration.

1. Log in as Admin.
2. Approve a club request and assign its coordinator.
3. Log out and log in as the coordinator.
4. Show the club dashboard and approve a student's membership request.
5. Create an event with a limited capacity, such as 30 participants.
6. Submit the event for approval.
7. Log back in as Admin and approve the event.
8. Log in as a Student and find the newly published event.
9. Register for the event.
10. Show the registration in the student's dashboard.
11. Log in as the coordinator and show the participant list.
12. Demonstrate that a duplicate registration is rejected.
13. Demonstrate that a student cannot access an admin approval endpoint.
14. Show the running Docker containers and the separate databases.

This sequence demonstrates the product's value and the main microservices interactions without needing a long presentation.

---

## 19. Success Criteria

The MVP is complete when:

- A student can register and log in.
- An administrator can approve a club and assign a coordinator.
- A student can request to join a club and a coordinator can process the request.
- A coordinator can create and submit an event.
- An administrator can approve the event.
- Students can discover and register for published events.
- Duplicate registrations and over-capacity registrations are prevented.
- Coordinators can view participants for their own events.
- The frontend communicates through the API Gateway.
- The four business microservices run independently and own separate databases.
- The entire application can be started using Docker Compose.

---

## 20. Future Enhancements

Once the MVP is stable, the team can choose one or two additions based on available time:

1. **QR-based attendance:** Generate a unique ticket token for each confirmed registration and let coordinators scan it at the venue.
2. **Notification Service:** Add a fifth Spring Boot service for in-app and email notifications.
3. **Waitlist:** Allow students to join a waitlist when an event is full.
4. **Certificates:** Generate participation certificates for verified attendees.
5. **Event analytics:** Show registrations, attendance, and participation charts.
6. **Event image uploads:** Store event posters using local storage for a demo or object storage for deployment.
7. **Calendar export:** Let students add registered events to their personal calendars.
8. **Search improvements:** Add pagination, sorting, and more filters.

Do not begin these enhancements until the MVP success criteria are satisfied.

---

## 21. Short Abstract for Report or Presentation

Campus Connect is a microservices-based college club and event management platform designed to centralize campus activities. The platform enables students to discover clubs, request memberships, browse events, and register for activities. Club coordinators can manage club memberships and create events, while college administrators can approve clubs and events. The backend consists of independent Spring Boot services for user management, club management, event management, and event registration. These services communicate through REST APIs and are accessed by the React frontend through a Spring Cloud API Gateway. Each service owns its data, and the application is containerized using Docker and deployed through Docker Compose. The project aims to simplify campus event coordination while demonstrating RESTful API design, service separation, authentication, database ownership, inter-service communication, and containerized deployment.

---

## 22. Final Technology Summary

| Area | Selected tools |
|---|---|
| Programming language | Java 21 |
| Backend framework | Spring Boot |
| API Gateway | Spring Cloud Gateway |
| Security | Spring Security, JWT, BCrypt |
| Inter-service calls | REST using WebClient or OpenFeign |
| ORM and persistence | Spring Data JPA, Hibernate |
| Database | MySQL |
| Frontend | React, Vite, Tailwind CSS |
| API documentation/testing | Springdoc OpenAPI, Swagger UI, Postman |
| Backend testing | JUnit 5, Mockito |
| Build | Maven, npm |
| Version control | Git, GitHub |
| Containers | Docker, Docker Compose |
| Diagrams | draw.io / Mermaid |
| IDE | IntelliJ IDEA Community, VS Code |

**Recommended starting point:** Finalize the API contracts and entity fields, then implement User Service authentication first. Once JWT authentication works, build Club Service and Event Service, followed by Registration Service. Keep the scope small, test each service independently, and integrate through the Gateway only after the individual APIs are stable.
