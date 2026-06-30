import { pgTable, text, serial, timestamp, real, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { propertiesTable } from "./properties";

export const roomsTable = pgTable("rooms", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id),
  name: text("name").notNull(),
  nameAr: text("name_ar"),
  type: text("type").notNull(), // single, double, suite, family, penthouse
  maxGuests: integer("max_guests").notNull(),
  bedrooms: integer("bedrooms").notNull().default(1),
  bathrooms: integer("bathrooms").notNull().default(1),
  pricePerNight: real("price_per_night").notNull(),
  totalRooms: integer("total_rooms").notNull().default(1),
  availableRooms: integer("available_rooms").notNull().default(1),
  amenities: text("amenities").array().notNull().default([]),
  images: text("images").array().notNull().default([]),
  available: boolean("available").notNull().default(true),
  roomStatus: text("room_status").notNull().default("available"), // available, unavailable
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({ id: true, createdAt: true });
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;
