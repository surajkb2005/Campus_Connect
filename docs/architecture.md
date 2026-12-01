# Campus Connect — Architecture

## Overview

Campus Connect is a microservices-based college club and event management platform built with four independent Spring Boot business services, a Spring Cloud Gateway, four isolated MySQL schemas, and a React + Vite frontend.

```mermaid
flowchart TD
    USER[Student / Coordinator / Admin]
    FE[React + Vite Frontend :5173]
    GW[Spring Cloud API Gateway :8080]

    US[User Service :8081]
    CS[Club Service :8082]
    ES[Event Service :8083]
    RS[Registration Service :8084]

    UDB[(user_db)]
    CDB[(club_db)]
    EDB[(event_db)]
    RDB[(registration_db)]

    USER --> FE
    FE --> GW
    GW --> US
    GW --> CS
    GW --> ES
    GW --> RS

    CS -->|GET /internal/users/id| US
    ES -->|GET /internal/clubs/clubId/coordinators/userId/check| CS
    RS -->|POST /internal/events/eventId/reserve-seat & release-seat| ES
    RS -->|GET /internal/clubs/clubId/coordinators/userId/check| CS
    RS -->|GET /internal/users/id| US

    US --> UDB
    CS --> CDB
    ES --> EDB
    RS --> RDB
```

## Service Boundaries

| Service | Port | Schema | Responsibility |
|---|---:|---|---|
| API Gateway | `8080` | — | Single public entry point, path routing, CORS |
| User Service | `8081` | `user_db` | Registration, BCrypt auth, HS256 JWT issuance, profiles, admin user lookup |
| Club Service | `8082` | `club_db` | Club creation/approval, memberships, coordinator checks, club positions |
| Event Service | `8083` | `event_db` | Event lifecycle (`DRAFT` → `PENDING` → `PUBLISHED`/`REJECTED`/`CANCELLED`/`COMPLETED`), filters, atomic seat count |
| Registration Service | `8084` | `registration_db` | Student event registration/cancellation, participant lists, seat-release compensation |
| Frontend | `5173` | — | Role-aware React + Vite SPA |

## Security Model

- Passwords are hashed with BCrypt (`UserService`).
- Self-registration forces the `STUDENT` global role (`ADMIN` accounts are seeded via `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
- Every downstream microservice validates HS256 JWTs independently (`spring-boot-starter-oauth2-resource-server`).
- Coordinator permissions are stored per-club in `club_db` and verified via `/internal/clubs/{clubId}/coordinators/{userId}/check`.
- Internal service endpoints (`/internal/users/**`, `/internal/events/**`) are not routed by the API Gateway and require the `X-Internal-Secret` header.

## Inter-Service Compensation Flow (Event Registration)

1. `RegistrationService` verifies the student does not already have a `CONFIRMED` registration for `(eventId, userId)`.
2. `RegistrationService` calls `POST /internal/events/{eventId}/reserve-seat` on `EventService`.
3. `EventService` executes an atomic SQL update (`registered_count = registered_count + 1` where `status = PUBLISHED`, `registration_deadline > now`, `starts_at > now`, and `registered_count < capacity`).
4. `RegistrationService` persists the `CONFIRMED` row in `registration_db`. If persistence throws an exception, it calls `POST /internal/events/{eventId}/release-seat` to compensate.
