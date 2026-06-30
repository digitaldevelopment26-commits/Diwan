import { defineConfig } from "drizzle-kit";
import { loadEnvFile } from "./src/load-env";

loadEnvFile();

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  schemaFilter: ["public"],
  tablesFilter: [
    "users",
    "properties",
    "rooms",
    "bookings",
    "payments",
    "reviews",
    "offers",
    "site_settings",
    "payment_settings",
    "payment_webhook_events",
    "loyalty_tiers",
    "user_loyalty_profiles",
    "reward_transactions",
    "referrals",
    "loyalty_audit_logs",
    "policies",
    "property_policies",
    "otp_sessions",
  ],
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
