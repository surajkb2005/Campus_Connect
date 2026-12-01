# Campus Connect

A microservices-based college club and event management platform built with **Spring Boot**, **Spring Cloud Gateway**, **MySQL**, and **React + Vite**.

- **Developers:** Suraj Krishna Banavalikar, Yash Ingale

## Architecture

| Component | Port | Database | Purpose |
|---|---:|---|---|
| Frontend (React + Vite) | `5173` | — | Role-aware UI for Guests, Students, Club Coordinators, and Admins |
| API Gateway | `8080` | — | Single entry point routing `/api/**` requests |
| User Service | `8081` | `user_db` | Auth, BCrypt passwords, HS256 JWTs, profiles, admin user search |
| Club Service | `8082` | `club_db` | Club requests, approvals, memberships, positions, coordinator verification |
| Event Service | `8083` | `event_db` | Event approval lifecycle, filters, capacity & atomic seat reservation |
| Registration Service | `8084` | `registration_db` | Event registration, cancellation, participant lists, seat compensation |

See [docs/architecture.md](docs/architecture.md), [docs/api-contracts.md](docs/api-contracts.md), and [docs/database-design.md](docs/database-design.md) for detailed design docs.

## Prerequisites

- Java 21+ (tested with JDK 21 / 26)
- Node.js 20+
- MySQL 8 running on `localhost:3306`

## Environment Variables

Backend services read the following environment variables (with local dev defaults where noted):

- `DB_USER` (default `root`)
- `DB_PASSWORD` (your local MySQL password)
- `JWT_SECRET` (32+ chars; identical across `user-service`, `club-service`, `event-service`, `registration-service`)
- `INTERNAL_SERVICE_SECRET` (shared secret for `/internal/**` endpoints)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` (optional on `user-service` to seed an initial `ADMIN` account on startup)

## Running Locally (6 Terminals)

Start each Spring Boot service (`DB_PASSWORD` required if your MySQL root user has a password):

```powershell
# Terminal 1 — User Service (:8081)
$env:DB_PASSWORD="<your_mysql_password>"
$env:ADMIN_EMAIL="<your_admin_email>"
$env:ADMIN_PASSWORD="<your_admin_password>"
cd Campus_Connect\services\user-service
.\mvnw.cmd spring-boot:run

# Terminal 2 — Club Service (:8082)
$env:DB_PASSWORD="<your_mysql_password>"
cd Campus_Connect\services\club-service
.\mvnw.cmd spring-boot:run

# Terminal 3 — Event Service (:8083)
$env:DB_PASSWORD="<your_mysql_password>"
cd Campus_Connect\services\event-service
.\mvnw.cmd spring-boot:run

# Terminal 4 — Registration Service (:8084)
$env:DB_PASSWORD="<your_mysql_password>"
cd Campus_Connect\services\registration-service
.\mvnw.cmd spring-boot:run

# Terminal 5 — API Gateway (:8080)
cd Campus_Connect\services\api-gateway
.\mvnw.cmd spring-boot:run
```

Start the frontend:

```powershell
# Terminal 6 — Frontend (:5173)
cd Campus_Connect\frontend
npm install
npm run dev
```

Open `http://localhost:5173/`.

## API Documentation (Swagger UI)

Once running, interactive OpenAPI / Swagger UI docs are available at:
- User Service: `http://localhost:8081/swagger-ui/index.html`
- Club Service: `http://localhost:8082/swagger-ui/index.html`
- Event Service: `http://localhost:8083/swagger-ui/index.html`
- Registration Service: `http://localhost:8084/swagger-ui/index.html`

## Running Tests

```powershell
$env:DB_PASSWORD="your_mysql_password"
cd Campus_Connect\services\user-service; .\mvnw.cmd test
cd ..\club-service; .\mvnw.cmd test
cd ..\event-service; .\mvnw.cmd test
cd ..\registration-service; .\mvnw.cmd test
cd ..\api-gateway; .\mvnw.cmd test
cd ..\..\frontend; npm run build
```

## Running with Docker Compose

1. Copy `.env.example` to `.env` in `Campus_Connect/` and set strong values:

```powershell
Copy-Item .env.example .env
```

2. Build and start the full stack (MySQL + 4 services + API Gateway + React/Nginx frontend):

```bash
docker compose up --build -d
```

3. Check running containers and logs:

```bash
docker compose ps
docker compose logs -f
```

4. Open `http://localhost:5173/`. Nginx proxies `/api/**` directly to `api-gateway:8080` over the private `campus_net` network.

5. Stop containers (preserving MySQL data volume):

```bash
docker compose down
```
