import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, reviewsTable, propertiesTable, bookingsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth";

const router: IRouter = Router();

router.get("/reviews", async (req, res): Promise<void> => {
  const { propertyId } = req.query;

  if (!propertyId) {
    res.status(400).json({ error: "propertyId is required" });
    return;
  }

  const reviews = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.propertyId, Number(propertyId)))
    .orderBy(sql`${reviewsTable.createdAt} DESC`);

  res.json(reviews);
});

router.get("/reviews/eligibility/:bookingId", requireAuth, async (req, res): Promise<void> => {
  const bookingId = Number(req.params.bookingId);
  if (!Number.isInteger(bookingId)) {
    res.status(400).json({ error: "Invalid booking ID" });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId));
  if (!booking || booking.userId !== req.session.userId) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const [existing] = await db.select({ id: reviewsTable.id }).from(reviewsTable).where(eq(reviewsTable.bookingId, bookingId));
  const checkedOut = new Date(booking.checkOut).getTime() < Date.now();
  const completedOrPastPaidStay =
    booking.status === "completed" ||
    (booking.status === "confirmed" && booking.paymentStatus === "paid" && checkedOut);
  const eligible = completedOrPastPaidStay && !existing;
  res.json({
    eligible,
    reason: existing ? "already_reviewed" : !completedOrPastPaidStay ? "booking_not_completed" : null,
    existingReviewId: existing?.id,
  });
});

router.post("/reviews", requireAuth, async (req, res): Promise<void> => {
  const { propertyId, bookingId, rating, comment, guestName } = req.body;

  if (!propertyId || !bookingId || !rating || !guestName) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    res.status(400).json({ error: "Rating must be between 1 and 5" });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, Number(bookingId)));
  if (!booking || booking.userId !== req.session.userId || booking.propertyId !== Number(propertyId)) {
    res.status(403).json({ error: "You can only review your own booking" });
    return;
  }
  const checkedOut = new Date(booking.checkOut).getTime() < Date.now();
  const completedOrPastPaidStay =
    booking.status === "completed" ||
    (booking.status === "confirmed" && booking.paymentStatus === "paid" && checkedOut);
  if (!completedOrPastPaidStay) {
    res.status(400).json({ error: "Only completed stays can be reviewed" });
    return;
  }

  const [existing] = await db
    .select({ id: reviewsTable.id })
    .from(reviewsTable)
    .where(and(eq(reviewsTable.bookingId, Number(bookingId)), eq(reviewsTable.userId, req.session.userId)));
  if (existing) {
    res.status(409).json({ error: "This booking has already been reviewed" });
    return;
  }

  const [review] = await db
    .insert(reviewsTable)
    .values({
      propertyId: Number(propertyId),
      userId: req.session.userId,
      bookingId: Number(bookingId),
      rating: numericRating,
      comment: typeof comment === "string" ? comment.trim().slice(0, 2000) : undefined,
      guestName,
    })
    .returning();

  // Update property rating and review count
  const [stats] = await db
    .select({
      avgRating: sql<number>`avg(${reviewsTable.rating})::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.propertyId, Number(propertyId)));

  await db
    .update(propertiesTable)
    .set({
      rating: Math.round((stats.avgRating ?? 0) * 10) / 10,
      reviewCount: stats.count ?? 0,
    })
    .where(eq(propertiesTable.id, Number(propertyId)));

  res.status(201).json(review);
});

export default router;
