import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookingsTable } from "./bookings";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const supportTicketsTable = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  ticketNumber: text("ticket_number").notNull(),
  type: text("type").notNull(),
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("open"),
  customerId: integer("customer_id").references(() => usersTable.id),
  ownerId: integer("owner_id").references(() => usersTable.id),
  propertyId: integer("property_id").references(() => propertiesTable.id),
  bookingId: integer("booking_id").references(() => bookingsTable.id),
  assignedAdminId: integer("assigned_admin_id").references(() => usersTable.id),
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  internalNotes: text("internal_notes"),
  resolutionNotes: text("resolution_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSupportTicketSchema = createInsertSchema(supportTicketsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertSupportTicket = z.infer<typeof insertSupportTicketSchema>;
export type SupportTicket = typeof supportTicketsTable.$inferSelect;
