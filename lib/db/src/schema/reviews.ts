import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { propertiesTable } from "./properties";
import { bookingsTable } from "./bookings";

export const reviewsTable = pgTable("reviews", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  bookingId: integer("booking_id").references(() => bookingsTable.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  guestName: text("guest_name").notNull(),
  status: text("status").notNull().default("approved"),
  reportCount: integer("report_count").notNull().default(0),
  adminReply: text("admin_reply"),
  ownerReply: text("owner_reply"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReviewSchema = createInsertSchema(reviewsTable).omit({ id: true, createdAt: true });
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviewsTable.$inferSelect;
