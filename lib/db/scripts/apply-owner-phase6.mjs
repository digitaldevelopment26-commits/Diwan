import pg from "pg";
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
for (const f of [".env", ".env.local"]) {
  const p = resolve(root, f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query(`CREATE TABLE IF NOT EXISTS owner_notifications (
  id serial PRIMARY KEY,
  owner_id integer NOT NULL REFERENCES users(id),
  notification_type text NOT NULL,
  title_key text NOT NULL,
  body_key text,
  href text,
  entity_type text,
  entity_id integer,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
)`);
await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS owner_notifications_dedup_idx
  ON owner_notifications (owner_id, notification_type, entity_id)`);
console.log("Owner phase 6 schema applied");
await pool.end();
