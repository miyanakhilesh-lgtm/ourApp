## Fullstack Application

This repository contains the combined code for both the backend and frontend of the Hire Horizon Hub project.  It is composed of two separate applications:

- `backend/` – an Express JS API server with MongoDB for persistence.  It exposes REST endpoints under `/api` for authentication, job management, applications and messages.  See `backend/README.md` for details.
- `frontend/` – a Vite + React single‐page application.  It provides the user interface for candidates, recruiters and admins.  See `frontend/README.md` for details.

### Running locally

1. **Install dependencies** for both subprojects.  From the root of this repository run:

   ```bash
   cd backend
   npm install
   cd ../frontend
   npm install
   ```

2. **Set up environment variables**:

   - Backend uses a `.env` file to configure the MongoDB URI, JWT secret and allowed CORS origin.  Copy `backend/.env.example` to `backend/.env` and edit the values as needed.
   - Frontend can optionally define `VITE_API_BASE_URL` in `frontend/.env` to point at your running API.  When omitted it falls back to `/api`, which will be proxied to the backend by Vite.

3. **Start the backend**:

   ```bash
   cd backend
   npm start
   ```

   By default the API listens on `http://localhost:8080`.  It advertises its health at `/api/health`.

4. **Start the frontend**:

   In a separate terminal, run:

   ```bash
   cd frontend
   npm run dev
   ```

   The Vite development server serves the SPA on `http://localhost:5173` and proxies all requests under `/api` to `http://localhost:8080`.  This makes it possible for the frontend to call the backend using relative `/api` URLs without any CORS issues.

### Project structure

```
fullstack/
├── backend/                 # Express JS API server
└── frontend/                # Vite + React single page application
    └── vite.config.js      # configured with a proxy to the API
```

### Connecting the applications

No code changes are required for the frontend to communicate with the backend: simply ensure that both services are running and that the proxy is configured correctly.  The backend already allows CORS from `http://localhost:5173` by default, and the frontend’s Vite server proxies `/api` requests to `http://localhost:8080`.  When deploying to production you can adjust the allowed origins and API base URL in the respective `.env` files.
