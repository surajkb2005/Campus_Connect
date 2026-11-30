# CampusConnect Frontend

React + Vite frontend for the CampusConnect MVP. It implements student registration/login, club discovery and membership requests, private position applications, coordinator tools for openings and events, public club event feeds, admin event tracking, and role-specific routes.

## Requirements

- Node.js 20 or later
- CampusConnect API Gateway running at `http://localhost:8080`
- User Service reachable through the Gateway

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

## API configuration

By default, the frontend calls `http://localhost:8080`. To change it, copy `.env.example` to `.env` and set:

```env
VITE_API_BASE_URL=http://localhost:8080
```

Restart Vite after changing environment variables.

## Authentication and routes

- `POST /api/auth/register` — student registration. The frontend does not send a role; the backend assigns `STUDENT`.
- `POST /api/auth/login` — login and JWT issuance.
- `GET /api/users/me` — restore/validate the current session and retrieve the authenticated profile.
- `PUT /api/users/me` — API client helper is prepared for profile editing; the current profile screen is read-only until the backend DTO fields are confirmed.

The JWT is stored in `sessionStorage` under `cc_token`. Protected API requests automatically attach `Authorization: Bearer <token>`. The app validates a saved token with `/api/users/me` on startup. A 401 response from a protected API call clears the local session.

Routes:

| Route | Access |
|---|---|
| `/login` | Public; redirects signed-in users to their dashboard |
| `/register` | Public; redirects signed-in users to their dashboard |
| `/student/dashboard` | Authenticated `STUDENT` |
| `/admin/dashboard` | Authenticated `ADMIN` |
| `/profile` | Any authenticated user |
| `/clubs` | Any authenticated user; approved clubs |
| `/clubs/:clubId` | Any authenticated user; club posts, openings, and own application statuses |
| `/clubs/:clubId/manage` | Authenticated club coordinator; server verifies club-specific permissions |
| `/events` | Any authenticated user; published club events |
| `/my-applications` | Authenticated `STUDENT`; their own position applications |
| `/admin/events` | Authenticated `ADMIN`; published and cancelled events |
| `/` | Redirects to the correct dashboard or login |

Global roles are `STUDENT` and `ADMIN`. Club coordinator permissions are club-specific and must be checked by the backend through Club Service; they are not a self-selected registration role.

Club position openings are public to signed-in users; submitted applications and statements are private to the applicant and that club's coordinator. Event creation, editing, and cancellation are limited to the verified coordinator for the event's club. Administrators can view all event records from the event tracker.

## Build

```powershell
npm run build
```

The production build is written to `dist/`.

## UI

The interface uses a sidebar app shell (`Header` in `src/App.jsx`), a data-driven dashboard (stat cards, weekly events step chart, activity donut from `src/components/Charts.jsx`), and a shared design system in `src/styles.css` (design tokens at the top). Dashboard figures come from the existing API endpoints; if one fails, the others still render.
