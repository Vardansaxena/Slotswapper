# SlotSwapper

Peer-to-peer time-slot scheduling. Users mark busy slots as "swappable" and can request swaps with other users. Accepting a swap exchanges slot ownership atomically.

## Stack
- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- ORM/DB: Prisma + SQLite (dev)
- Auth: JWT (Bearer)

## Project structure
- server/ — Express API, Prisma schema/migrations
- web/ — Vite React app (to be implemented)

## Prerequisites
- Node.js LTS installed and on PATH
- PowerShell (for the commands below)

## Setup
1) Install dependencies
- Backend
  - `cd server`
  - `npm install`
- Frontend
  - `cd ../web`
  - `npm install`

2) Environment
- Backend `.env` (already created during scaffold):
```
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET=dev_secret_change_me
```

3) Database
- From `server/`:
  - `npm run prisma:migrate` (creates SQLite DB and applies migrations)
  - `npm run prisma:generate` (ensures Prisma Client is generated)

4) Seed sample data
- From `server/`:
  - `npm run seed`
- Creates users and events:
  - alice@example.com / password123
  - bob@example.com / password123

## Run
- Backend (from `server/`):
  - Dev: `npm run dev` (http://localhost:4000)
  - Prod: `npm run build && npm start`
- Frontend (from `web/`):
  - Dev: `npm run dev` (http://localhost:5173 by default)

## API (summary)
All protected endpoints require `Authorization: Bearer <token>` header.

- Auth
  - `POST /api/auth/signup` { name, email, password }
  - `POST /api/auth/login` { email, password } → { token, user }

- Events (owned by authenticated user)
  - `GET /api/events`
  - `POST /api/events` { title, startTime: ISO, endTime: ISO, status?: BUSY|SWAPPABLE|SWAP_PENDING }
  - `PATCH /api/events/:id` partial body of above
  - `DELETE /api/events/:id`

- Swaps
  - `GET /api/swappable-slots` (others’ events with status=SWAPPABLE)
  - `POST /api/swap-request` { mySlotId, theirSlotId } → locks both to SWAP_PENDING
  - `POST /api/swap-response/:requestId` { accept: boolean }
    - accept=true → exchange owners, set both BUSY, request ACCEPTED
    - accept=false → restore both to SWAPPABLE, request REJECTED

## Quick test (PowerShell)
```powershell
# Login
$alice = iwr -UseBasicParsing -Method Post http://localhost:4000/api/auth/login -ContentType 'application/json' -Body '{"email":"alice@example.com","password":"password123"}' | ConvertFrom-Json

# List my events
iwr -UseBasicParsing http://localhost:4000/api/events -Headers @{ Authorization = "Bearer $($alice.token)" }

# Swappable slots from others
$swaps = iwr -UseBasicParsing http://localhost:4000/api/swappable-slots -Headers @{ Authorization = "Bearer $($alice.token)" } | ConvertFrom-Json
$swaps
```

## Troubleshooting
- "@prisma/client did not initialize": run `npm run prisma:generate` in `server/`.
- Windows PATH issues for npm/node: ensure `C:\\Program Files\\nodejs` is in PATH before running installs.
- Prisma migrate on SQLite: delete `server/prisma/dev.db` and `server/prisma/migrations` to reset (dev only).

## Next steps
- Implement frontend pages: Auth, Dashboard, Marketplace, Requests
- Wire API calls with JWT and live state updates
