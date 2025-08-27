# HHH Backend (Express + MongoDB)

## Setup

1. Create a `.env` file in `backend/` with:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hhh
JWT_SECRET=replace_me_with_a_long_random_string
CORS_ORIGIN=http://localhost:5173
```

2. Install deps and run:

```
cd backend
npm install
npm run dev
```

Health check: GET http://localhost:5000/api/health

## Routes

- Auth
  - POST `/api/auth/register` { email, password, role?, name?, company? }
  - POST `/api/auth/login` { email, password }

- Jobs
  - GET `/api/jobs` (list)
  - GET `/api/jobs/:id?bumpViews=true|false`
  - GET `/api/jobs/owner/:email` (auth)
  - POST `/api/jobs` (auth)
  - PATCH `/api/jobs/:id` (auth)
  - POST `/api/jobs/:id/toggle-archive` (auth)
  - POST `/api/jobs/:id/clone` (auth)
  - DELETE `/api/jobs/:id` (auth)

- Applications
  - GET `/api/applications/job/:jobId` (auth)
  - GET `/api/applications/candidate/:email` (auth)
  - POST `/api/applications/apply` (auth) { jobId, email?, candidate? }
  - POST `/api/applications/:id/status` (auth) { status }

- Messages (all require auth)
  - GET `/api/messages`
  - GET `/api/messages/:id`
  - POST `/api/messages/with` { otherEmail, initialBody? }
  - POST `/api/messages/:id/send` { body }
  - POST `/api/messages/:id/mark-read`

## Notes
- Include `Authorization: Bearer <token>` for protected routes (use token from login/register).
- Adjust `CORS_ORIGIN` to your frontend dev server URL. 