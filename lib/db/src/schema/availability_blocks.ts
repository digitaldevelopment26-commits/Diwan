import { integer, pgTable, real, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const availabilityBlocksTable = pgTable("availability_blocks", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id, { onDelete: "cascade" }),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  blockType: text("block_type").notNull().default("blocked"),
  nightlyPrice: real("nightly_price"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAvailabilityBlockSchema = createInsertSchema(availabilityBlocksTable).omit({
  id: true,
  createdAt: true,
});
export type InsertAvailabilityBlock = z.infer<typeof insertAvailabilityBlockSchema>;
export type AvailabilityBlock = typeof availabilityBlocksTable.$inferSelect;
