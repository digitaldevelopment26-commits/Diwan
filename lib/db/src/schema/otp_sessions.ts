import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

export const otpSessionsTable = pgTable("otp_sessions", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  otpCode: text("otp_code"),           // null in Twilio mode; set in dev-mode
  name: text("name"),                  // set during registration flow
  role: text("role").notNull().default("customer"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type OtpSession = typeof otpSessionsTable.$inferSelect;
