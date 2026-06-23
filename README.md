# Tasklane — Task Management Web App

A full-stack task management application with user authentication, full CRUD
for tasks, and live real-time sync across tabs/devices via WebSockets.

Built to be a clear reference for full-stack structure: a REST API backend,
a React single-page frontend, JWT-based auth, and a Socket.IO layer for
real-time updates.

## Stack

| Layer       | Technology                                      |
|-------------|--------------------------------------------------|
| Frontend    | React 18, Vite, React Router, Axios, Socket.IO client |
| Backend     | Node.js, Express, Socket.IO server              |
| Auth        | JSON Web Tokens (JWT), bcrypt password hashing  |
| Data store  | lowdb (file-based JSON) — easy to swap for a real DB |

## Project structure

```
task-manager/
├── backend/
│   ├── src/
│   │   ├── config/        # db.js (lowdb setup), socket.js (Socket.IO setup)
│   │   ├── middleware/     # auth.js (JWT guard), errorHandler.js
│   │   ├── models/         # User.js, Task.js — data access layer
│   │   ├── routes/         # auth.js, tasks.js — Express route handlers
│   │   ├── utils/          # jwt.js, seed.js
│   │   ├── app.js          # Express app + route wiring
│   │   └── server.js       # HTTP server + Socket.IO bootstrap (entry point)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # client.js — Axios instance + endpoint wrappers
│   │   ├── components/      # TaskCard, TaskFormModal, ProtectedRoute
│   │   ├── context/         # AuthContext.jsx — global auth state
│   │   ├── hooks/           # useTaskSocket.js — WebSocket connection hook
│   │   ├── pages/           # LoginPage, RegisterPage, BoardPage
│   │   ├── styles/          # tokens.css — design tokens (color/type/spacing)
│   │   ├── App.jsx          # Router setup
│   │   └── main.jsx         # React entry point
│   ├── .env.example
│   └── package.json
└── data/                    # JSON "database" file is created here at runtime
```

## How the pieces fit together

1. **Auth**: `POST /api/auth/register` and `/login` issue a JWT. The frontend
   stores it in `localStorage` and attaches it to every API request via an
   Axios interceptor (`src/api/client.js`), and to the WebSocket handshake
   (`src/hooks/useTaskSocket.js`). The backend's `authenticate` middleware
   (`src/middleware/auth.js`) verifies the JWT on every protected route.

2. **CRUD**: `src/routes/tasks.js` exposes `GET/POST/PUT/DELETE /api/tasks`,
   all scoped to the logged-in user's `id` so users only ever see their own
   tasks. `src/models/Task.js` is the only place that touches the database.

3. **Real-time updates**: whenever a task is created, updated, or deleted via
   the REST API, the route handler also emits a Socket.IO event
   (`task:created`, `task:updated`, `task:deleted`) to that user's private
   room (`src/config/socket.js`). Every open tab/device for that user
   receives the event and merges it into local state
   (`BoardPage.jsx`), so multiple sessions stay in sync without polling.

4. **Responsive UI**: `BoardPage.css` uses a CSS grid that collapses from a
   3-column board to a single stacked column under 768px, and the sidebar
   becomes a slim top bar on mobile.

## Setup & running locally

### Prerequisites
- Node.js 18+ and npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # adjust JWT_SECRET for production use
npm run seed               # optional: creates demo@example.com / demo1234 with sample tasks
npm run dev                 # starts the API + WebSocket server on http://localhost:5000
```

### 2. Frontend

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env       # defaults already point at localhost:5000
npm run dev                 # starts the Vite dev server on http://localhost:5173
```

Open `http://localhost:5173`, register a new account (or log in with the
seeded demo account), and start creating tasks. Open the app in a second
browser tab while logged in as the same user to see real-time sync in action.

### 3. Production build (frontend)

```bash
cd frontend
npm run build      # outputs static files to frontend/dist
npm run preview    # serve the production build locally to verify it
```

Deploy `frontend/dist` to any static host, and the `backend/` folder to any
Node host (Render, Railway, Fly.io, a VPS, etc). Remember to set
`CLIENT_ORIGIN` in the backend's `.env` to your deployed frontend URL, and
`VITE_API_URL` / `VITE_SOCKET_URL` in the frontend's `.env` to your deployed
backend URL before building.

## API reference

| Method | Endpoint             | Auth required | Description                  |
|--------|-----------------------|----------------|-------------------------------|
| POST   | `/api/auth/register`  | No             | Create an account             |
| POST   | `/api/auth/login`     | No             | Log in, receive a JWT         |
| GET    | `/api/auth/me`        | Yes            | Get the current user profile  |
| GET    | `/api/tasks`          | Yes            | List the current user's tasks |
| POST   | `/api/tasks`          | Yes            | Create a task                 |
| GET    | `/api/tasks/:id`      | Yes            | Get a single task             |
| PUT    | `/api/tasks/:id`      | Yes            | Update a task                 |
| DELETE | `/api/tasks/:id`      | Yes            | Delete a task                 |

Task fields: `title` (required), `description`, `status` (`todo` |
`in_progress` | `done`), `priority` (`low` | `medium` | `high`), `dueDate`
(ISO 8601 string or `null`).

## Swapping in a real database

`src/models/User.js` and `src/models/Task.js` are the only files that talk to
`lowdb`. To move to PostgreSQL/MongoDB/etc., reimplement the exported
functions in those two files with equivalent queries — nothing in `routes/`
or `middleware/` needs to change.

## Notes & next steps

- Passwords are hashed with bcrypt; never stored in plain text.
- The JWT secret in `.env.example` is a placeholder — always replace it with
  a long random value before deploying.
- This uses a file-based JSON store for simplicity and zero setup. It's
  great for learning and local development, but isn't meant for concurrent
  production traffic — see "Swapping in a real database" above.
- Possible extensions: task comments, file attachments, team/shared
  workspaces, drag-and-drop reordering between columns, email notifications.
