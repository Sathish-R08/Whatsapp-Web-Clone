import { Router } from "express";
import { hashPassword } from "../authUtil.js";
import { getPool } from "../db.js";
import { mapUser, mapUserPublic } from "../format.js";

export const usersRouter = Router();

usersRouter.post("/", async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";
    if (!email) {
      return res
        .status(400)
        .json({ error: "email is required and cannot be empty" });
    }
    if (!password) {
      return res.status(400).json({ error: "password is required" });
    }
    const rawName =
      typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const displayName = rawName || email;
    const hashed = await hashPassword(password);
    const { rows } = await getPool().query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, created_at, name`,
      [email, hashed, displayName]
    );
    return res.status(201).json(mapUser(rows[0]));
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({ error: "email already exists" });
    }
    console.error(err);
    return res.status(500).json({ error: "failed to create user" });
  }
});

usersRouter.get("/", async (_req, res) => {
  try {
    const { rows } = await getPool().query(
      `SELECT id, name, created_at FROM users ORDER BY created_at ASC`
    );
    return res.status(200).json(rows.map(mapUserPublic));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "failed to fetch users" });
  }
});
