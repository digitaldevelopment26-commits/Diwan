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
await pool.query(`CREATE TABLE IF NOT EXISTS property_pricing_rules (
  id serial PRIMARY KEY,
  property_id integer NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  owner_id integer NOT NULL REFERENCES users(id),
  rule_type text NOT NULL DEFAULT 'weekend',
  label text,
  price_per_night real,
  discount_percent real,
  min_nights integer NOT NULL DEFAULT 1,
  start_date text,
  end_date text,
  days_of_week text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
)`);
await pool.query(`CREATE TABLE IF NOT EXISTS owner_promotions (
  id serial PRIMARY KEY,
  owner_id integer NOT NULL REFERENCES users(id),
  property_id integer NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  title text NOT NULL,
  title_ar text,
  promotion_type text NOT NULL DEFAULT 'percentage',
  discount_percent real,
  fixed_discount real,
  start_date text NOT NULL,
  end_date text NOT NULL,
  min_nights integer NOT NULL DEFAULT 1,
  max_redemptions integer,
  redemption_count integer NOT NULL DEFAULT 0,
  stackable boolean NOT NULL DEFAULT false,
  funded_by text NOT NULL DEFAULT 'owner',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
)`);
console.log("Owner phase 4 schema applied");
await pool.end();
