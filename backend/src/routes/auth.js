import { Router } from "express";
import { hashPassword, verifyPassword } from "../authUtil.js";
import { getPool } from "../db.js";
import { mapUser } from "../format.js";

export const authRouter = Router();

function readCredentials(req) {
  const email =
    typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  return { email, password };
}

/**
 * Register — new user only. 409 if email already taken.
 */
authRouter.post("/register", async (req, res) => {
  try {
    const { email, password } = readCredentials(req);
    const displayName =
      typeof req.body?.name === "string" ? req.body.name.trim() : "";

    if (!displayName) {
      return res.status(400).json({ error: "name is required" });
    }
    if (!email) {
      return res.status(400).json({ error: "email is required" });
    }
    if (!password) {
      return res.status(400).json({ error: "password is required" });
    }

    const pool = getPool();

    const { rows: existing } = await pool.query(
      `SELECT 1 FROM users WHERE lower(email) = lower($1)`,
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        error: "Account already exists. Please login.",
      });
    }

    const hash = await hashPassword(password);
    const { rows: created } = await pool.query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, created_at, name`,
      [email, hash, displayName]
    );

    return res.status(201).json(mapUser(created[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "registration failed" });
  }
});

/**
 * Login — existing users only.
 */
authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = readCredentials(req);

    if (!email) {
      return res.status(400).json({ error: "email is required" });
    }
    if (!password) {
      return res.status(400).json({ error: "password is required" });
    }

    const pool = getPool();

    const { rows } = await pool.query(
      `SELECT id, email, created_at, password_hash, name
       FROM users WHERE lower(email) = lower($1)`,
      [email]
    );

    const existing = rows[0];

    if (!existing) {
      return res.status(404).json({
        error: "Email not found. Please register first.",
      });
    }

    if (!(await verifyPassword(password, existing.password_hash))) {
      return res.status(401).json({
        error: "Invalid password. Please try again.",
      });
    }

    return res.status(200).json(
      mapUser({
        id: existing.id,
        email: existing.email,
        created_at: existing.created_at,
        name: existing.name,
      })
    );
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "login failed" });
  }
});

/**
 * Reset password (no OTP — DB update only).
 * Body: { email, password }
 */
authRouter.post("/reset-password", async (req, res) => {
  try {
    const { email, password } = readCredentials(req);

    if (!email) {
      return res.status(400).json({ error: "email is required" });
    }
    if (!password) {
      return res.status(400).json({ error: "password is required" });
    }

    const pool = getPool();

    const { rows } = await pool.query(
      `SELECT id FROM users WHERE lower(email) = lower($1)`,
      [email]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "User not found." });
    }

    const hash = await hashPassword(password);
    await pool.query(
      `UPDATE users SET password_hash = $2 WHERE id = $1`,
      [rows[0].id, hash]
    );

    return res.status(200).json({
      message: "Password updated. Please login.",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "password reset failed" });
  }
});
