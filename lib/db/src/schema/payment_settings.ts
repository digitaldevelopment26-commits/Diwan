import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Payment settings stored as key-value pairs.
// Keys used by the application:
//   gateway         — 'thawani' | 'tap' | 'paytabs'
//   api_key         — gateway publishable/API key (admin-managed)
//   secret_key      — gateway secret key (admin-managed, never sent to frontend)
//   test_mode       — 'true' | 'false'
//   currency        — 'OMR'
//   commission_pct  — platform commission percentage e.g. '5'
//   service_fee     — fixed service fee per booking in OMR e.g. '2.500'

export const paymentSettingsTable = pgTable("payment_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPaymentSettingSchema = createInsertSchema(paymentSettingsTable);
export type InsertPaymentSetting = z.infer<typeof insertPaymentSettingSchema>;
export type PaymentSetting = typeof paymentSettingsTable.$inferSelect;
