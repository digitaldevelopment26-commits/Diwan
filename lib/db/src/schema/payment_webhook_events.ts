import { boolean, jsonb, serial, text, timestamp, uniqueIndex, pgTable } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const paymentWebhookEventsTable = pgTable("payment_webhook_events", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(),
  eventId: text("event_id").notNull(),
  eventType: text("event_type").notNull(),
  rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>().notNull(),
  signature: text("signature"),
  verified: boolean("verified").notNull().default(false),
  processed: boolean("processed").notNull().default(false),
  processingError: text("processing_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("payment_webhook_events_provider_event_id_idx").on(table.provider, table.eventId),
]);

export const insertPaymentWebhookEventSchema = createInsertSchema(paymentWebhookEventsTable).omit({
  id: true,
  createdAt: true,
  processedAt: true,
});
export type InsertPaymentWebhookEvent = z.infer<typeof insertPaymentWebhookEventSchema>;
export type PaymentWebhookEvent = typeof paymentWebhookEventsTable.$inferSelect;
