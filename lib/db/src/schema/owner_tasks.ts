import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookingsTable } from "./bookings";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const ownerTasksTable = pgTable("owner_tasks", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  propertyId: integer("property_id").references(() => propertiesTable.id, { onDelete: "set null" }),
  bookingId: integer("booking_id").references(() => bookingsTable.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  taskType: text("task_type").notNull().default("cleaning"),
  dueDate: text("due_date"),
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("todo"),
  assignedTo: text("assigned_to"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOwnerTaskSchema = createInsertSchema(ownerTasksTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOwnerTask = z.infer<typeof insertOwnerTaskSchema>;
export type OwnerTask = typeof ownerTasksTable.$inferSelect;
