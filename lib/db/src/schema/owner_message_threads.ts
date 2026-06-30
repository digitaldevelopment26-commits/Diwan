import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookingsTable } from "./bookings";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const ownerMessageThreadsTable = pgTable("owner_message_threads", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  guestId: integer("guest_id").references(() => usersTable.id),
  guestName: text("guest_name").notNull(),
  propertyId: integer("property_id").references(() => propertiesTable.id, { onDelete: "set null" }),
  bookingId: integer("booking_id").references(() => bookingsTable.id, { onDelete: "set null" }),
  subject: text("subject").notNull(),
  status: text("status").notNull().default("open"),
  unreadOwner: integer("unread_owner").notNull().default(0),
  lastMessagePreview: text("last_message_preview"),
  internalNotes: text("internal_notes"),
  escalated: boolean("escalated").notNull().default(false),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOwnerMessageThreadSchema = createInsertSchema(ownerMessageThreadsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOwnerMessageThread = z.infer<typeof insertOwnerMessageThreadSchema>;
export type OwnerMessageThread = typeof ownerMessageThreadsTable.$inferSelect;
