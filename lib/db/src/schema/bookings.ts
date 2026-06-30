import {
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { propertiesTable } from "./properties";
import { roomsTable } from "./rooms";

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id),
  roomId: integer("room_id").references(() => roomsTable.id),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  guestName: text("guest_name").notNull(),
  guestEmail: text("guest_email").notNull(),
  guestPhone: text("guest_phone"),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  guests: integer("guests").notNull(),
  nightPrice: real("night_price").notNull().default(0),
  numberOfNights: integer("number_of_nights").notNull().default(1),
  cleaningFee: real("cleaning_fee").notNull().default(0),
  taxAmount: real("tax_amount").notNull().default(0),
  discountAmount: real("discount_amount").notNull().default(0),
  extraGuestFee: real("extra_guest_fee").notNull().default(0),
  totalPrice: real("total_price").notNull(),
  totalAmount: real("total_amount").notNull().default(0),
  currency: text("currency").notNull().default("OMR"),
  pricingBreakdown: jsonb("pricing_breakdown_json").$type<Record<string, unknown>>().notNull().default({}),
  serviceFee: real("service_fee").notNull().default(0),
  status: text("status").notNull().default("held"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  paymentSessionId: text("payment_session_id"),
  notes: text("notes"),
  holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("bookings_property_availability_idx").on(table.propertyId, table.checkIn, table.checkOut, table.status),
  index("bookings_room_availability_idx").on(table.roomId, table.checkIn, table.checkOut, table.status),
  index("bookings_user_created_at_idx").on(table.userId, table.createdAt),
  index("bookings_status_created_at_idx").on(table.status, table.createdAt),
]);

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({
  id: true,
  createdAt: true,
  totalPrice: true,
  totalAmount: true,
  serviceFee: true,
  status: true,
  paymentStatus: true,
  paymentSessionId: true,
  holdExpiresAt: true,
  pricingBreakdown: true,
});
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
