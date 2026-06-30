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
await pool.query(`CREATE TABLE IF NOT EXISTS owner_message_threads (
  id serial PRIMARY KEY,
  owner_id integer NOT NULL REFERENCES users(id),
  guest_id integer REFERENCES users(id),
  guest_name text NOT NULL,
  property_id integer REFERENCES properties(id) ON DELETE SET NULL,
  booking_id integer REFERENCES bookings(id) ON DELETE SET NULL,
  subject text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  unread_owner integer NOT NULL DEFAULT 0,
  last_message_preview text,
  internal_notes text,
  escalated boolean NOT NULL DEFAULT false,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
)`);
await pool.query(`CREATE TABLE IF NOT EXISTS owner_messages (
  id serial PRIMARY KEY,
  thread_id integer NOT NULL REFERENCES owner_message_threads(id) ON DELETE CASCADE,
  sender_id integer REFERENCES users(id),
  sender_role text NOT NULL DEFAULT 'owner',
  body text NOT NULL,
  is_internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
)`);
await pool.query(`CREATE TABLE IF NOT EXISTS owner_settings (
  id serial PRIMARY KEY,
  owner_id integer NOT NULL UNIQUE REFERENCES users(id),
  business_name text,
  business_phone text,
  business_email text,
  payout_method text DEFAULT 'bank_transfer',
  payout_details text,
  preferred_language text DEFAULT 'en',
  notify_new_booking boolean NOT NULL DEFAULT true,
  notify_booking_cancelled boolean NOT NULL DEFAULT true,
  notify_payment boolean NOT NULL DEFAULT true,
  notify_check_in boolean NOT NULL DEFAULT true,
  notify_check_out boolean NOT NULL DEFAULT true,
  notify_messages boolean NOT NULL DEFAULT true,
  notify_reviews boolean NOT NULL DEFAULT true,
  notify_payouts boolean NOT NULL DEFAULT true,
  notify_admin boolean NOT NULL DEFAULT true,
  default_check_in_instructions text,
  default_cancellation_policy text,
  team_members_note text,
  updated_at timestamptz NOT NULL DEFAULT now()
)`);
console.log("Owner phase 5 schema applied");
await pool.end();
