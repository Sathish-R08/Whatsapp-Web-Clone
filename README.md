# WhatsApp Web Clone

Full-stack WhatsApp-style chat demo: **React** (Vite) + **Tailwind CSS**, **Express** API on **PostgreSQL** (ideal with **[Neon](https://neon.tech)**), and **Socket.IO** for live delivery.

**Auth:** register with display **name**, **email**, **password** (**bcryptjs** on the server). **No JWT** — the session lives in **`localStorage`** (`email`, `name`, **`_id`**). The sidebar uses **`GET /users`** (**`_id`** + **`name`** only).

This README explains **how to run the backend locally**, **how to run the frontend locally**, **which environment variables to set**, and **how to set up PostgreSQL** (Neon or any Postgres URL compatible with **`node-postgres`**).

## Tech stack

| Area | Packages |
| ---- | -------- |
| Frontend | React 19, Vite 8, Tailwind 4, React Router 7, Axios, Socket.IO client |
| Backend | Node 18+, Express 4, Socket.IO 4, `pg`, **bcryptjs** |

## Prerequisites

- [Node.js](https://nodejs.org/) **18+** (`engines` in `backend/package.json` and `frontend/package.json`)
- PostgreSQL URL for **`DATABASE_URL`** (e.g. from **[Neon](https://neon.tech)**)

## Repository layout

| Path | Role |
| ---- | ---- |
| [`backend/`](backend/) | REST + Socket.IO. Env: **`DATABASE_URL`**, **`PORT`**. CORS constant **`DEV_CLIENT_ORIGIN`** in [`backend/src/server.js`](backend/src/server.js). |
| [`frontend/`](frontend/) | SPA. Env **`VITE_API_URL`** = API base (Axios + Socket.IO client). |

## Environment variables

Copy the example files, then edit **`.env`** (never commit real secrets).

### Backend (`backend/.env`)

| Variable | Required | Description | Example |
| -------- | -------- | ----------- | ------- |
| `DATABASE_URL` | **Yes** | Full PostgreSQL connection URI the **`pg`** driver accepts. Neon usually ends with **`?sslmode=require`**. Copy from **`backend/.env.example`**. | `postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require` |
| `PORT` | No | HTTP API + Socket.IO port. Default **`5000`**. Must match **`VITE_API_URL`** on the frontend. | `5000` |

See **[`backend/.env.example`](backend/.env.example)** for Neon copy/paste instructions and password encoding notes.

### Frontend (`frontend/.env`)

| Variable | Required | Description | Example |
| -------- | -------- | ----------- | ------- |
| `VITE_API_URL` | Recommended | Backend base URL (**no trailing slash**). Used by Axios and **`socket.io-client`**. Defaults to **`http://localhost:5000`** if unset. | `http://localhost:5000` |
| `VITE_API_TIMEOUT_MS` | No | Axios timeout in milliseconds. Defaults to **`30000`**. | `30000` |

See **`frontend/.env.example`**.

## Database setup

1. Create a Postgres database (**[Neon](https://neon.tech)** is the path documented here; free tier is enough for local dev).
2. In Neon: open your project → **Connect** → copy the **`postgresql://…`** string (often already includes **`sslmode=require`**).
3. Put that string on one line in **`backend/.env`**: **`DATABASE_URL=…`** (**no space** after **`=`**). Prefer Neon’s UI copy so passwords are usually pre-encoded.

If you build the URI by hand and the password contains **`@ : / # ? % +`** or spaces, [percent-encode](https://developer.mozilla.org/en-US/docs/Glossary/Percent-encoding) those characters **or** set a simpler password in Neon for local dev.

**Self-hosted Postgres:** use any URI **`pg`** accepts (e.g. `postgresql://user:password@localhost:5432/your_db`). Ensure the backend can reach the host; for Neon-style SSL the app configures TLS when **`DATABASE_URL`** is not localhost (see **`backend/src/db.js`**).

On first **`npm start`** in **`backend/`**, **`users`** and **`messages`** tables are created; legacy **`username`** is migrated toward **`email`** where applicable.

## Run the backend locally

1. **`cd backend`**
2. Copy **`backend/.env.example`** → **`backend/.env`** and set **`DATABASE_URL`** (and **`PORT`** if not using 5000).
3. **`npm install`**
4. **`npm start`** — or **`npm run dev`** for **`node --watch`** (restart on file changes).

**Success:** Terminal shows **`[DB] PostgreSQL ready.`** and **`API listening on http://localhost:PORT`**. If **`DATABASE_URL`** is missing or invalid you get a **`[DB]`** error at startup.

## Run the frontend locally

1. **`cd frontend`**
2. Copy **`frontend/.env.example`** → **`frontend/.env`** and set **`VITE_API_URL`** to match the backend (**`http://localhost:5000`** if **`PORT=5000`**).
3. **`npm install`**
4. **`npm run dev`** — open the URL Vite prints (default **`http://localhost:5173`**).

Keep the backend running in another terminal; register or log in, then use chat.

## Quick reference (both apps)

Use **two terminals** (backend first).

| Step | Where | Commands |
| ---- | ----- | -------- |
| 1 | **`backend/`** | `.env` with **`DATABASE_URL`** → **`npm install`** → **`npm start`** |
| 2 | **`frontend/`** | `.env` with **`VITE_API_URL=http://localhost:5000`** (or your **`PORT`**) → **`npm install`** → **`npm run dev`** |

---

**Production build preview (optional):** **`cd frontend`** → **`npm run build`** → **`npm run preview`** — if the preview origin is not **`http://localhost:5173`**, change **`DEV_CLIENT_ORIGIN`** in [`backend/src/server.js`](backend/src/server.js) to match.

## CORS and Socket.IO (dev)

Browser **origin** is the **frontend** (e.g. **`http://localhost:5173`**), not the API (**`http://localhost:5000`**). **`backend/src/server.js`** sets **`DEV_CLIENT_ORIGIN`** for both Express **`cors()`** and Socket.IO (**`credentials: true`**).

The chat client uses **`socket.io-client`** against **`backendUrl`** from **`VITE_API_URL`**, **`withCredentials: true`**, **`transports`: polling then WebSocket**.

If you change the dev URL (**`127.0.0.1`**, **`[::1]`**, or another port), **`DEV_CLIENT_ORIGIN`** must match exactly. Deployments should replace hardcoded **`DEV_CLIENT_ORIGIN`** with config for the real SPA origin.

## REST API

| Method | Path | Description |
| ------ | ---- | ----------- |
| `POST` | `/auth/register` | Body **`{ name, email, password }`**. **201** user (`mapUser` shape). **409** `{ "error": "Account already exists. Please login." }` |
| `POST` | `/auth/login` | **`{ email, password }`**. **200** user. **404** / **401** with error strings below. |
| `POST` | `/auth/reset-password` | **`{ email, password }`**. **200** `{ "message": "Password updated. Please login." }` · **404** `{ "error": "User not found." }` |
| `POST` | `/users` | **`{ email, password }`**, optional **`name`** (else name = email). **400** duplicate: `email already exists`. |
| `GET` | `/users` | Sidebar list: **`_id`**, **`name?`** |
| `POST` | `/messages` | **`{ senderId, receiverId, text }`** (UUIDs → normalized lowercase). **404** **`sender or receiver not found`** if IDs missing from DB |
| `GET` | `/messages/:senderId/:receiverId` | Thread both directions |

UUIDs invalid → **400**.

**Login/register errors**

- **`POST /auth/login`**: Unknown email → **404** `"Email not found. Please register first."` · Wrong password → **401** `"Invalid password. Please try again."`
- **`POST /auth/register`**: Duplicate email → **409** `"Account already exists. Please login."` — frontend stores **201** in **`whatsapp_clone_user`** and routes to **`/chat`**.

After switching databases, sign in again. Stale **`localStorage`** **`_id`** can make **`POST /messages`** return **404**.

## Socket.IO events

| Event | Direction | Notes |
| ----- | --------- | ----- |
| `join_user` | client → server | **`{ userId }`** → server **`join`**s room **`user:<uuid>`**. |
| `receive_message` | server → client | Same JSON as **`POST /messages` 201**: **`_id`**, **`text`**, **`timestamp`**, **`senderId`**, **`receiverId`** with **`senderId`** / **`receiverId`** as **`{ _id, name? }`**. |

---

*Thanks for reading.*
