import { Router, type IRouter } from "express";
import { eq, and, inArray, sql } from "drizzle-orm";
import { db, bookingsTable, propertiesTable } from "@workspace/db";
import { canManageProperty, requireAuth, requireRole } from "../middleware/auth";
import {
  assertBookingTransition,
  calculateBookingPrice,
  expireBookingIfNeeded,
  getHoldExpiresAt,
  getNumberOfNights,
  hasAvailabilityConflict,
  isBookingStatus,
  loadApprovedProperty,
  normalizeBookingDate,
} from "../lib/booking-lifecycle";

const router: IRouter = Router();

const bookingWithProperty = {
  id: bookingsTable.id,
  propertyId: bookingsTable.propertyId,
  roomId: bookingsTable.roomId,
  userId: bookingsTable.userId,
  guestName: bookingsTable.guestName,
  guestEmail: bookingsTable.guestEmail,
  guestPhone: bookingsTable.guestPhone,
  checkIn: bookingsTable.checkIn,
  checkOut: bookingsTable.checkOut,
  guests: bookingsTable.guests,
  nightPrice: bookingsTable.nightPrice,
  numberOfNights: bookingsTable.numberOfNights,
  cleaningFee: bookingsTable.cleaningFee,
  serviceFee: bookingsTable.serviceFee,
  taxAmount: bookingsTable.taxAmount,
  discountAmount: bookingsTable.discountAmount,
  extraGuestFee: bookingsTable.extraGuestFee,
  totalPrice: bookingsTable.totalPrice,
  totalAmount: bookingsTable.totalAmount,
  currency: bookingsTable.currency,
  pricingBreakdown: bookingsTable.pricingBreakdown,
  status: bookingsTable.status,
  paymentStatus: bookingsTable.paymentStatus,
  notes: bookingsTable.notes,
  holdExpiresAt: bookingsTable.holdExpiresAt,
  createdAt: bookingsTable.createdAt,
  property: {
    id: propertiesTable.id, name: propertiesTable.name, nameAr: propertiesTable.nameAr,
    description: propertiesTable.description, type: propertiesTable.type, city: propertiesTable.city,
    address: propertiesTable.address, pricePerNight: propertiesTable.pricePerNight, maxGuests: propertiesTable.maxGuests,
    bedrooms: propertiesTable.bedrooms, bathrooms: propertiesTable.bathrooms, amenities: propertiesTable.amenities,
    images: propertiesTable.images, rating: propertiesTable.rating, reviewCount: propertiesTable.reviewCount,
    featured: propertiesTable.featured, hostName: propertiesTable.hostName, latitude: propertiesTable.latitude,
    longitude: propertiesTable.longitude, createdAt: propertiesTable.createdAt, ownerId: propertiesTable.ownerId,
  },
};

router.get("/bookings/summary", requireRole("super_admin"), async (_req, res): Promise<void> => {
  const [stats] = await db.select({
    totalBookings: sql<number>`count(*)::int`,
    confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')::int`,
    pending: sql<number>`count(*) filter (where ${bookingsTable.status} in ('held', 'pending_payment'))::int`,
    cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} = 'cancelled')::int`,
    completed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'completed')::int`,
    totalRevenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} != 'cancelled'), 0)::float`,
  }).from(bookingsTable);

  const recentBookings = await db.select(bookingWithProperty)
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .orderBy(sql`${bookingsTable.createdAt} DESC`)
    .limit(5);

  res.json({
    totalBookings: stats.totalBookings ?? 0,
    confirmed: stats.confirmed ?? 0, pending: stats.pending ?? 0,
    cancelled: stats.cancelled ?? 0, completed: stats.completed ?? 0,
    totalRevenue: stats.totalRevenue ?? 0, recentBookings,
  });
});

router.get("/bookings", requireAuth, async (req, res): Promise<void> => {
  const { userId, propertyId, status, propertyIds } = req.query;
  const conditions = [];
  const sessionUserId = req.session.userId;
  if (!sessionUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (req.session.role === "customer") {
    conditions.push(eq(bookingsTable.userId, sessionUserId));
  } else if (req.session.role === "owner") {
    const requestedIds = new Set<number>();
    if (propertyId) requestedIds.add(Number(propertyId));
    if (propertyIds && typeof propertyIds === "string") {
      for (const id of propertyIds.split(",").map(Number).filter(Boolean)) requestedIds.add(id);
    }

    const ownedProperties = await db
      .select({ id: propertiesTable.id })
      .from(propertiesTable)
      .where(eq(propertiesTable.ownerId, sessionUserId));
    const ownedIds = ownedProperties.map((property) => property.id);
    const filteredIds = requestedIds.size > 0
      ? ownedIds.filter((id) => requestedIds.has(id))
      : ownedIds;

    if (filteredIds.length === 0) {
      res.json([]);
      return;
    }
    conditions.push(inArray(bookingsTable.propertyId, filteredIds));
  } else {
    if (userId) conditions.push(eq(bookingsTable.userId, Number(userId)));
    if (propertyId) conditions.push(eq(bookingsTable.propertyId, Number(propertyId)));
    if (propertyIds && typeof propertyIds === "string") {
      const ids = propertyIds.split(",").map(Number).filter(Boolean);
      if (ids.length > 0) conditions.push(inArray(bookingsTable.propertyId, ids));
    }
  }
  if (status && typeof status === "string") {
    if (!isBookingStatus(status)) { res.status(400).json({ error: "Invalid booking status" }); return; }
    conditions.push(eq(bookingsTable.status, status));
  }

  const bookings = await db.select(bookingWithProperty)
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${bookingsTable.createdAt} DESC`);

  res.json(bookings);
});

router.get("/bookings/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid booking ID" }); return; }
  const [rawBooking] = await db.select(bookingWithProperty)
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(bookingsTable.id, id));
  const expiredBooking = rawBooking ? await expireBookingIfNeeded(db, rawBooking as any) : undefined;
  const booking = rawBooking && expiredBooking
    ? {
        ...rawBooking,
        status: expiredBooking.status,
        paymentStatus: expiredBooking.paymentStatus,
        holdExpiresAt: expiredBooking.holdExpiresAt,
      }
    : undefined;
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }

  // Ownership check: customers can only see their own bookings; owners see bookings for their properties; admins see all
  const role = req.session.role;
  const sessionUserId = req.session.userId;
  if (role === "customer" && booking.userId !== sessionUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (role === "owner" && booking.property?.ownerId !== sessionUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  res.json(booking);
});

router.post("/bookings", requireAuth, async (req, res): Promise<void> => {
  const { propertyId, roomId, guestName, guestEmail, guestPhone, checkIn, checkOut, guests, notes } = req.body;
  const sessionUserId = req.session.userId;
  if (!sessionUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (!propertyId || !guestName || !guestEmail || !checkIn || !checkOut || !guests) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }

  const propertyIdNumber = Number(propertyId);
  const roomIdNumber = roomId ? Number(roomId) : undefined;
  if (!Number.isInteger(propertyIdNumber) || (roomId !== undefined && !Number.isInteger(roomIdNumber))) {
    res.status(400).json({ error: "Invalid property or room ID" }); return;
  }

  const normalizedCheckIn = normalizeBookingDate(checkIn);
  const normalizedCheckOut = normalizeBookingDate(checkOut);
  if (!normalizedCheckIn || !normalizedCheckOut) {
    res.status(400).json({ error: "Invalid check-in or check-out date" }); return;
  }

  let nights: number;
  try {
    nights = getNumberOfNights(normalizedCheckIn, normalizedCheckOut);
  } catch {
    res.status(400).json({ error: "Invalid check-in or check-out date" }); return;
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount <= 0) {
    res.status(400).json({ error: "Invalid guest count" }); return;
  }

  try {
    const result: { booking: typeof bookingsTable.$inferSelect; property: typeof propertiesTable.$inferSelect } | { error: { status: number; message: string } } = await db.transaction(async (tx) => {
      const property = await loadApprovedProperty(tx, propertyIdNumber);
      if (!property) {
        return { error: { status: 404, message: "Property not found" } } as const;
      }
      if (guestCount > property.maxGuests) {
        return { error: { status: 400, message: "Invalid guest count" } } as const;
      }

      const conflict = await hasAvailabilityConflict(tx, {
        propertyId: propertyIdNumber,
        roomId: roomIdNumber,
        checkIn: normalizedCheckIn,
        checkOut: normalizedCheckOut,
      });
      if (conflict) {
        return { error: { status: 409, message: "This property is not available for the selected dates." } } as const;
      }

      const price = calculateBookingPrice(property, nights);
      const [booking] = await tx.insert(bookingsTable).values({
        propertyId: propertyIdNumber,
        roomId: roomIdNumber,
        userId: sessionUserId,
        guestName,
        guestEmail,
        guestPhone,
        checkIn: normalizedCheckIn,
        checkOut: normalizedCheckOut,
        guests: guestCount,
        ...price,
        status: "held",
        paymentStatus: "pending",
        notes,
        holdExpiresAt: getHoldExpiresAt(),
      }).returning();

      return { booking, property } as const;
    });

    if ("error" in result) {
      res.status(result.error.status).json({ error: result.error.message });
      return;
    }

    res.status(201).json({ ...result.booking, property: result.property });
  } catch (error) {
    req.log.error({ error }, "Booking creation failed");
    res.status(500).json({ error: "Failed to create booking" });
  }
});

router.patch("/bookings/:id/cancel", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid booking ID" }); return; }
  const [existing] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Booking not found" }); return; }
  if (req.session.role === "customer" && existing.userId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  if (req.session.role === "owner" && !(await canManageProperty(req, res, existing.propertyId))) return;
  assertBookingTransition(existing.status, "cancelled");
  const [booking] = await db.update(bookingsTable).set({ status: "cancelled" }).where(eq(bookingsTable.id, id)).returning();
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  res.json(booking);
});

router.patch("/bookings/:id/approve", requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid booking ID" }); return; }
  const [existing] = await db.select({ propertyId: bookingsTable.propertyId }).from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Booking not found" }); return; }
  if (!(await canManageProperty(req, res, existing.propertyId))) return;
  const [current] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!current) { res.status(404).json({ error: "Booking not found" }); return; }
  assertBookingTransition(current.status, "confirmed");
  const [booking] = await db.update(bookingsTable).set({ status: "confirmed" }).where(eq(bookingsTable.id, id)).returning();
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  res.json(booking);
});

router.patch("/bookings/:id/status", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid booking ID" }); return; }
  const { status, paymentStatus, notes } = req.body;
  const validStatuses = ["draft", "held", "pending_payment", "confirmed", "checked_in", "completed", "cancelled", "expired", "payment_failed", "refunded", "partially_refunded"];
  const validPaymentStatuses = ["pending", "paid", "failed", "refunded", "cancelled"];
  if (status && !validStatuses.includes(status)) {
    res.status(400).json({ error: "Invalid status" }); return;
  }
  if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
    res.status(400).json({ error: "Invalid payment status" }); return;
  }
  const updates: Partial<typeof bookingsTable.$inferInsert> = {};
  const [current] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!current) { res.status(404).json({ error: "Booking not found" }); return; }
  if (status) {
    assertBookingTransition(current.status, status);
    updates.status = status;
  }
  if (paymentStatus) updates.paymentStatus = paymentStatus;
  if (typeof notes === "string") updates.notes = notes;
  const [booking] = await db.update(bookingsTable).set(updates).where(eq(bookingsTable.id, id)).returning();
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  res.json(booking);
});

export default router;
