# WhatsApp Web Clone

Full-stack WhatsApp-style chat demo: **React** (Vite) + **Tailwind CSS**, **Express** API on **PostgreSQL** (ideal with **[Neon](https://neon.tech)**), and **Socket.IO** for live delivery.

**Auth:** register with display **name**, **email**, **password** (**bcryptjs** on the server). **No JWT** — the session lives in **`localStorage`** (`email`, `name`, **`_id`**). The sidebar uses **`GET /users`** (**`_id`** + **`name`** only).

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

## Quick start

Use **two terminals** (backend first).

| Step | Where | What to run |
| ---- | ----- | ----------- |
| 1 | `backend/` | Copy [`.env.example`](backend/.env.example) → `.env`, set **`DATABASE_URL`** → `npm install` → `npm start` (or `npm run dev` with watch). |
| 2 | `frontend/` | Copy [`.env.example`](frontend/.env.example) → `.env`, `VITE_API_URL=http://localhost:5000` → `npm install` → **`npm run dev`**. |

**Expected:** Backend logs `[DB] PostgreSQL ready.` and `API listening on http://localhost:5000`; Vite shows **`http://localhost:5173`**. Sign up or log in, pick a peer, chat.

## Backend setup

1. `cd backend`
2. Copy **`backend/.env.example`** → **`backend/.env`**
3. Set variables:

| Variable | Notes |
| -------- | ----- |
| `DATABASE_URL` | Neon or local Postgres. Neon URIs normally include **`?sslmode=require`**. |
| `PORT` | Default **5000**; **`VITE_API_URL`** must match (**`http://localhost:<PORT>`**). |

**Neon URL**

1. [Neon Console](https://console.neon.tech) → project → **Connect** / connection string.
2. Paste one line after **`DATABASE_URL=`** (no space after **`=`**). Prefer Neon’s pasted string so the password is already encoded.
3. Password with **`@ : / # ? % +`** or spaces must be [percent-encoded](https://developer.mozilla.org/en-US/docs/Glossary/Percent-encoding), or use a simpler Neon password.

**Scripts:** `npm start` → `node src/server.js` · `npm run dev` → `node --watch src/server.js`

On boot, tables **`users`** and **`messages`** are created if missing; legacy **`username`** column is migrated toward **`email`** when present.

## Frontend setup

1. `cd frontend`
2. **`frontend/.env.example`** → **`frontend/.env`**
3. API base URL:

```env
VITE_API_URL=http://localhost:5000

# Optional (default 30000)
# VITE_API_TIMEOUT_MS=30000
```

If **`VITE_API_URL`** is empty, [`frontend/src/config/api.js`](frontend/src/config/api.js) defaults to **`http://localhost:5000`**.

4. **`npm install`** · **`npm run dev`** → open **`http://localhost:5173`**

Production-style check: **`npm run build`** then **`npm run preview`** — update backend **`DEV_CLIENT_ORIGIN`** to match preview origin/port if it is not `:5173`.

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
