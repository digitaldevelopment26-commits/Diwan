import { integer, pgTable, real, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookingsTable } from "./bookings";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const ownerPayoutsTable = pgTable("owner_payouts", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookingsTable.id),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id),
  grossAmount: real("gross_amount").notNull(),
  commissionAmount: real("commission_amount").notNull(),
  netAmount: real("net_amount").notNull(),
  status: text("status").notNull().default("pending"),
  bankStatus: text("bank_status").notNull().default("missing"),
  paymentRef: text("payment_ref"),
  adminNotes: text("admin_notes"),
  payoutDate: timestamp("payout_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("owner_payouts_booking_id_idx").on(table.bookingId),
]);

export const insertOwnerPayoutSchema = createInsertSchema(ownerPayoutsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOwnerPayout = z.infer<typeof insertOwnerPayoutSchema>;
export type OwnerPayout = typeof ownerPayoutsTable.$inferSelect;
