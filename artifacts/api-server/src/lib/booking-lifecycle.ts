import { and, eq, inArray, ne, or, sql } from "drizzle-orm";
import {
  bookingsTable,
  propertiesTable,
  type Booking,
  type Property,
} from "@workspace/db";

export const BOOKING_STATUSES = [
  "draft",
  "held",
  "pending_payment",
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
  "expired",
  "payment_failed",
  "refunded",
  "partially_refunded",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
  "held",
  "pending_payment",
  "confirmed",
  "checked_in",
];

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  draft: ["held", "cancelled"],
  held: ["pending_payment", "expired", "cancelled"],
  pending_payment: ["confirmed", "payment_failed", "expired", "cancelled"],
  confirmed: ["checked_in", "completed", "cancelled", "refunded", "partially_refunded"],
  checked_in: ["completed"],
  completed: ["refunded", "partially_refunded"],
  cancelled: [],
  expired: [],
  payment_failed: ["held", "pending_payment", "cancelled"],
  refunded: [],
  partially_refunded: ["refunded"],
};

export function assertBookingTransition(from: string, to: BookingStatus): void {
  if (!isBookingStatus(from)) {
    throw new Error(`Unknown booking status: ${from}`);
  }

  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new Error(`Invalid booking status transition: ${from} -> ${to}`);
  }
}

export function isBookingStatus(status: string): status is BookingStatus {
  return (BOOKING_STATUSES as readonly string[]).includes(status);
}

export function getBookingHoldMinutes(): number {
  const raw = process.env["BOOKING_HOLD_MINUTES"] ?? "15";
  const minutes = Number(raw);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 15;
}

export function getHoldExpiresAt(now = new Date()): Date {
  return new Date(now.getTime() + getBookingHoldMinutes() * 60 * 1000);
}

export function normalizeBookingDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return value.slice(0, 10);
}

export function getNumberOfNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new Error("Invalid check-in or check-out date");
  }

  return Math.ceil((end.getTime() - start.getTime()) / 86400000);
}

export function calculateBookingPrice(property: Property, nights: number) {
  const nightPrice = property.pricePerNight;
  const cleaningFee = 0;
  const serviceFee = 0;
  const taxAmount = 0;
  const discountAmount = 0;
  const extraGuestFee = 0;
  const subtotal = nightPrice * nights;
  const totalAmount = Number(
    (subtotal + cleaningFee + serviceFee + taxAmount + extraGuestFee - discountAmount).toFixed(3),
  );

  return {
    nightPrice,
    numberOfNights: nights,
    cleaningFee,
    serviceFee,
    taxAmount,
    discountAmount,
    extraGuestFee,
    totalPrice: totalAmount,
    totalAmount,
    currency: "OMR",
    pricingBreakdown: {
      nightPrice,
      nights,
      subtotal,
      cleaningFee,
      serviceFee,
      taxAmount,
      discountAmount,
      extraGuestFee,
      totalAmount,
      currency: "OMR",
    },
  };
}

type DbReader = {
  select: typeof import("@workspace/db").db.select;
};

export async function expireBookingIfNeeded(
  database: typeof import("@workspace/db").db,
  booking: Booking,
): Promise<Booking> {
  if (
    (booking.status === "held" || booking.status === "pending_payment") &&
    booking.holdExpiresAt &&
    booking.holdExpiresAt <= new Date()
  ) {
    assertBookingTransition(booking.status, "expired");
    const [expired] = await database
      .update(bookingsTable)
      .set({ status: "expired", paymentStatus: "cancelled" })
      .where(eq(bookingsTable.id, booking.id))
      .returning();
    return expired ?? booking;
  }

  return booking;
}

export async function hasAvailabilityConflict(
  database: DbReader,
  input: {
    propertyId: number;
    roomId?: number | null;
    checkIn: string;
    checkOut: string;
    excludeBookingId?: number;
  },
): Promise<boolean> {
  const now = new Date();
  const conditions = [
    eq(bookingsTable.propertyId, input.propertyId),
    inArray(bookingsTable.status, BLOCKING_BOOKING_STATUSES),
    sql`${bookingsTable.checkIn} < ${input.checkOut}`,
    sql`${bookingsTable.checkOut} > ${input.checkIn}`,
    or(
      inArray(bookingsTable.status, ["confirmed", "checked_in"]),
      sql`${bookingsTable.holdExpiresAt} is null`,
      sql`${bookingsTable.holdExpiresAt} > ${now}`,
    ),
  ];

  if (input.roomId) {
    conditions.push(eq(bookingsTable.roomId, input.roomId));
  }

  if (input.excludeBookingId) {
    conditions.push(ne(bookingsTable.id, input.excludeBookingId));
  }

  const [conflict] = await database
    .select({ id: bookingsTable.id })
    .from(bookingsTable)
    .where(and(...conditions))
    .limit(1);

  return !!conflict;
}

export async function loadApprovedProperty(
  database: DbReader,
  propertyId: number,
) {
  const [property] = await database
    .select()
    .from(propertiesTable)
    .where(eq(propertiesTable.id, propertyId));

  if (!property || property.status !== "approved") return null;
  return property;
}
