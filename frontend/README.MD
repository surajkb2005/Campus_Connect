# CampusConnect Frontend

React + Vite frontend for the CampusConnect MVP. This starter implements the student login and registration flow against the existing Spring Boot API Gateway.

## Requirements

- Node.js 20 or later
- The CampusConnect API Gateway running at `http://localhost:8080`
- User Service reachable through the Gateway

## Run locally

From this directory:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

The Gateway CORS configuration in this repository currently permits `http://localhost:5173`.

## API configuration

By default, the frontend calls `http://localhost:8080`. To change it, copy `.env.example` to `.env` and set:

```env
VITE_API_BASE_URL=http://localhost:8080
```

Restart the Vite development server after changing environment variables.

## Implemented flow

- Student registration: `POST /api/auth/register`
- Login: `POST /api/auth/login`
- Current profile: `GET /api/users/me` with `Authorization: Bearer <token>`
- Logout: clears the browser session token

The registration request intentionally does not send a role. The backend assigns `STUDENT` to self-registered users. The JWT is stored in `sessionStorage`, so it is cleared when the browser tab's session ends. The frontend calls `/api/users/me` on reload to validate an existing session.

## Build

```powershell
npm run build
```

The production build is written to `dist/`.
