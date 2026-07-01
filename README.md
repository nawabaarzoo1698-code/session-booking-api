# Session Booking API

A REST API for a platform where users book sessions with teachers, built with **Node.js, TypeScript, Express.js, MongoDB, and Mongoose**.

## Tech Stack

- Node.js + TypeScript
- Express.js
- MongoDB + Mongoose
- Centralized error handling (`try/catch` in every controller + a shared error-handling middleware)

## Project Structure

```
session-booking-api/
├── src/
│   ├── config/
│   │   └── db.ts                  # MongoDB connection
│   ├── models/
│   │   ├── User.ts
│   │   ├── Teacher.ts
│   │   └── Session.ts
│   ├── controllers/
│   │   ├── user.controller.ts
│   │   ├── teacher.controller.ts  # bonus: create/list teachers (needed for testing)
│   │   └── session.controller.ts
│   ├── routes/
│   │   ├── user.routes.ts
│   │   ├── teacher.routes.ts
│   │   └── session.routes.ts
│   ├── middlewares/
│   │   └── errorHandler.ts        # centralized error handler + 404 handler
│   ├── utils/
│   │   └── ApiError.ts            # custom error class
│   ├── app.ts                     # express app & middleware wiring
│   └── server.ts                  # entry point
├── .env.example
├── package.json
├── tsconfig.json
└── postman_collection.json
```

## Setup Instructions

### Prerequisites
- Node.js >= 18
- MongoDB running locally (or a MongoDB Atlas connection string)

### 1. Install dependencies
```bash
cd session-booking-api
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and update values as needed:
```bash
cp .env.example .env
```
```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/session-booking-db
NODE_ENV=development
```

### 3. Run in development (hot reload)
```bash
npm run dev
```

### 4. Build & run in production
```bash
npm run build
npm start
```

The API will be available at `http://localhost:5000`.

Health check: `GET /health`

## Database Schemas

**User**: `fullName, email (unique), phone, timestamps`

**Teacher**: `fullName, email, specialization, experience, timestamps`

**Session**: `teacherId (ObjectId ref Teacher), userId (ObjectId ref User | null), startTime, endTime, status (AVAILABLE | BOOKED | COMPLETED), completedAt, timestamps`

## API Reference

### Bonus: Teacher endpoints (needed to seed data for testing)
- `POST /teachers` — body: `{ fullName, email, specialization, experience }`
- `GET /teachers` — list all teachers

### API 1 — Create User
`POST /users`
```json
{
  "fullName": "Jane Doe",
  "email": "jane@example.com",
  "phone": "9876543210"
}
```
Returns `201` with the created user. Returns `409` if the email already exists.

### API 2 — Create Session
`POST /sessions`
```json
{
  "teacherId": "<teacher_object_id>",
  "startTime": "2026-07-01T09:00:00.000Z",
  "endTime": "2026-07-01T10:00:00.000Z"
}
```
- Validates the teacher exists (`404` if not).
- Validates `endTime > startTime` (`400` if not).
- Defaults `status` to `AVAILABLE`.

### API 3 — Available Sessions for Booking
`GET /sessions/available?dateTimestamp={timestamp}`

`dateTimestamp` is a Unix timestamp in **milliseconds** (e.g. `Date.now()` in JS, or `1751328000000`). Returns all `AVAILABLE` sessions whose `startTime` falls on that calendar date (00:00:00.000 → 23:59:59.999 local server time), implemented via the **MongoDB Aggregation Pipeline** (`$match` + `$lookup` on `teachers` + `$sort`).

### API 4 — Book Session
`POST /sessions/:id/book`
```json
{ "userId": "<user_object_id>" }
```
Rules enforced:
- `404` if the user doesn't exist.
- `404` if the session doesn't exist.
- `409` if the session is not currently `AVAILABLE` (covers "already booked" / already completed cases).
- On success: status → `BOOKED`, `userId` set, returns `200`.

### API 5 — Mark Session Complete
`PATCH /sessions/:id/complete`
- `404` if the session doesn't exist.
- `409` if the session is not currently `BOOKED`.
- On success: status → `COMPLETED`, `completedAt` set to now, returns `200`.

### API 6 — User Session List
`GET /users/:id/sessions`

Returns sessions for the user split into:
```json
{
  "success": true,
  "data": {
    "upcomingSessions": [ /* status: BOOKED */ ],
    "completedSessions": [ /* status: COMPLETED */ ]
  }
}
```
Implemented using the **MongoDB Aggregation Pipeline** (`$match` + `$lookup` on `teachers` + `$facet` to split into the two buckets in a single query).

## Error Handling

- Every controller wraps its logic in `try/catch` and forwards errors to `next(error)`.
- A centralized `errorHandler` middleware (registered last in `app.ts`) inspects the error and returns a consistent JSON shape:
```json
{ "success": false, "message": "..." }
```
- Handles custom `ApiError`s, Mongoose `ValidationError`, duplicate-key (`11000`) errors, and invalid ObjectId `CastError`s, mapping each to the correct HTTP status code (400 / 404 / 409 / 500).

## Postman Collection

Import `postman_collection.json` into Postman. It includes requests for every endpoint above, with a collection variable `baseUrl` (default `http://localhost:5000`) and variables (`teacherId`, `userId`, `sessionId`) that auto-populate from responses via test scripts, so you can run the requests top-to-bottom (Create Teacher → Create User → Create Session → Get Available Sessions → Book Session → Complete Session → Get User Sessions) without manual copy-pasting.

## Suggested Test Flow

1. `POST /teachers` → copy returned `_id`
2. `POST /users` → copy returned `_id`
3. `POST /sessions` with the teacher's `_id` and a `startTime`/`endTime` on a known date
4. `GET /sessions/available?dateTimestamp=<that date as ms timestamp>` → confirm the session appears
5. `POST /sessions/:id/book` with the user's `_id` → confirm status becomes `BOOKED`
6. `POST /sessions/:id/book` again → confirm `409 Conflict`
7. `PATCH /sessions/:id/complete` → confirm status becomes `COMPLETED`
8. `GET /users/:id/sessions` → confirm the session now appears under `completedSessions`
