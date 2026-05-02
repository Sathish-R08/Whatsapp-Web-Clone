import "./loadEnv.js";
import cors from "cors";
import express from "express";
import http from "http";
import { getPool, initDb } from "./db.js";
import { canonicalUuid } from "./ids.js";
import { Server } from "socket.io";
import { authRouter } from "./routes/auth.js";
import { usersRouter } from "./routes/users.js";
import { messagesRouter } from "./routes/messages.js";

const PORT = Number(process.env.PORT) || 5000;

/** Browser origin during Vite dev (CORS compares to the frontend URL, not the API port). */
const DEV_CLIENT_ORIGIN = "http://localhost:5173";

async function bootstrap() {
  let pool;
  try {
    pool = getPool();
  } catch (e) {
    console.error("[DB]", e.message);
    console.error("Set DATABASE_URL in backend/.env (Neon: postgresql://…)");
    process.exit(1);
  }

  const conn = await pool.connect();
  try {
    await initDb(conn);
  } finally {
    conn.release();
  }

  console.log("[DB] PostgreSQL ready.");

  const app = express();

  app.use(
    cors({
      origin: DEV_CLIENT_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json());

  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: DEV_CLIENT_ORIGIN,
      methods: ["GET", "POST"],
      credentials: true,
    },
    allowEIO3: false,
  });

  io.on("connection", (socket) => {
    socket.on("join_user", (payload, ack) => {
      const uid = canonicalUuid(payload?.userId);
      if (!uid) {
        if (typeof ack === "function") ack({ ok: false, error: "invalid userId" });
        return;
      }
      socket.join(`user:${uid}`);
      socket.data.currentUserId = uid;
      if (typeof ack === "function") ack({ ok: true });
    });
  });

  app.set("io", io);

  app.use("/auth", authRouter);
  app.use("/users", usersRouter);
  app.use("/messages", messagesRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "not found" });
  });

  httpServer.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("[DB]", err.message);
  process.exit(1);
});
