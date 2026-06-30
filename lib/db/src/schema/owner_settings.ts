import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const ownerSettingsTable = pgTable("owner_settings", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id).unique(),
  businessName: text("business_name"),
  businessPhone: text("business_phone"),
  businessEmail: text("business_email"),
  payoutMethod: text("payout_method").default("bank_transfer"),
  payoutDetails: text("payout_details"),
  preferredLanguage: text("preferred_language").default("en"),
  notifyNewBooking: boolean("notify_new_booking").notNull().default(true),
  notifyBookingCancelled: boolean("notify_booking_cancelled").notNull().default(true),
  notifyPayment: boolean("notify_payment").notNull().default(true),
  notifyCheckIn: boolean("notify_check_in").notNull().default(true),
  notifyCheckOut: boolean("notify_check_out").notNull().default(true),
  notifyMessages: boolean("notify_messages").notNull().default(true),
  notifyReviews: boolean("notify_reviews").notNull().default(true),
  notifyPayouts: boolean("notify_payouts").notNull().default(true),
  notifyAdmin: boolean("notify_admin").notNull().default(true),
  defaultCheckInInstructions: text("default_check_in_instructions"),
  defaultCancellationPolicy: text("default_cancellation_policy"),
  teamMembersNote: text("team_members_note"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOwnerSettingsSchema = createInsertSchema(ownerSettingsTable).omit({
  id: true,
  updatedAt: true,
});
export type InsertOwnerSettings = z.infer<typeof insertOwnerSettingsSchema>;
export type OwnerSettings = typeof ownerSettingsTable.$inferSelect;
