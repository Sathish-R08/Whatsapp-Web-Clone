import "./loadEnv.js";
import pg from "pg";

let pool;

function normalizeDatabaseUrl(raw) {
  if (raw == null || String(raw).trim() === "") return "";
  let s = String(raw).trim();
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  const lead = s.search(/postgres(ql)?:\/\//i);
  if (lead >= 1) s = s.slice(lead);
  return s.trim();
}

/**
 * node-postgres + pg-connection-string: `sslmode=require` will change meaning in pg v9.
 * Neon (and many hosts) ship `sslmode=require`; the driver recommends adding
 * `uselibpqcompat=true` until you opt into explicit `sslmode=verify-full`.
 * @see https://github.com/brianc/node-postgres/issues
 */
function ensureNodePgSslCompat(uri) {
  if (!uri || /localhost|127\.0\.0\.1/i.test(uri)) return uri;
  if (/uselibpqcompat\s*=/i.test(uri)) return uri;
  if (!/sslmode\s*=\s*require/i.test(uri)) return uri;
  return uri.includes("?") ? `${uri}&uselibpqcompat=true` : `${uri}?uselibpqcompat=true`;
}

export function getPool() {
  if (!pool) {
    const url = ensureNodePgSslCompat(
      normalizeDatabaseUrl(process.env.DATABASE_URL)
    );
    if (!url) {
      throw new Error("Missing DATABASE_URL in backend/.env");
    }
    const isLocal =
      /localhost/i.test(url) || /127\.0\.0\.1/i.test(url);
    pool = new pg.Pool({
      connectionString: url,
      ...(isLocal
        ? {}
        : { ssl: { rejectUnauthorized: true } }),
      max: 10,
    });
  }
  return pool;
}

export async function initDb(client) {
  await client.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto";');
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await client.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'username'
      ) THEN
        ALTER TABLE users RENAME COLUMN username TO email;
      END IF;
    END $$;
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_messages_pair_time
      ON messages (sender_id, receiver_id, timestamp);
  `);
  await client.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
  `);
  await client.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(255);
  `);
}
