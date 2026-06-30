import { Router, type IRouter } from "express";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  db,
  availabilityBlocksTable,
  bookingsTable,
  ownerMessageThreadsTable,
  ownerMessagesTable,
  ownerNotificationsTable,
  ownerPayoutsTable,
  ownerPromotionsTable,
  ownerSettingsTable,
  ownerTasksTable,
  supportTicketsTable,
  paymentsTable,
  propertiesTable,
  propertyPricingRulesTable,
  propertyPoliciesTable,
  reviewsTable,
  usersTable,
} from "@workspace/db";
import { canManageProperty, currentUserId, isSuperAdmin, requireAuth, requireRole } from "../middleware/auth";
import { computeListingQuality } from "../lib/owner-listing-quality";
import { syncOwnerPayouts, COMMISSION_RATE } from "../lib/owner-payouts";
import { listOwnerNotifications } from "../lib/owner-notifications";

const router: IRouter = Router();

function pctChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function resolveOwnerId(req: { session: { userId?: number; role?: string }; query: Record<string, unknown> }): number {
  const q = Number(req.query.ownerId);
  if (isSuperAdmin(req as Parameters<typeof isSuperAdmin>[0]) && q) return q;
  return currentUserId(req as Parameters<typeof currentUserId>[0]);
}

function rangeToDays(range: string): number {
  if (range === "7d") return 7;
  if (range === "90d") return 90;
  return 30;
}

async function getOwnerPropertyIds(ownerId: number, propertyId?: number): Promise<number[]> {
  const props = await db
    .select({ id: propertiesTable.id })
    .from(propertiesTable)
    .where(
      propertyId
        ? and(eq(propertiesTable.ownerId, ownerId), eq(propertiesTable.id, propertyId))
        : eq(propertiesTable.ownerId, ownerId),
    );
  return props.map((p) => p.id);
}

router.get("/owner/dashboard", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  const range = String(req.query.range ?? "30d");
  const days = rangeToDays(range);

  const [owner] = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, ownerId));

  if (!owner) {
    res.status(404).json({ error: "Owner not found" });
    return;
  }

  const propIds = await getOwnerPropertyIds(ownerId, propertyId);
  const properties = await db
    .select({
      id: propertiesTable.id,
      name: propertiesTable.name,
      status: propertiesTable.status,
      images: propertiesTable.images,
      description: propertiesTable.description,
      nameAr: propertiesTable.nameAr,
      amenities: propertiesTable.amenities,
      pricePerNight: propertiesTable.pricePerNight,
      latitude: propertiesTable.latitude,
      longitude: propertiesTable.longitude,
      rating: propertiesTable.rating,
      reviewCount: propertiesTable.reviewCount,
    })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, ownerId));

  const policyCounts = propIds.length > 0
    ? await db
      .select({
        propertyId: propertyPoliciesTable.propertyId,
        count: sql<number>`count(*)::int`,
      })
      .from(propertyPoliciesTable)
      .where(and(inArray(propertyPoliciesTable.propertyId, propIds), eq(propertyPoliciesTable.isEnabled, true)))
      .groupBy(propertyPoliciesTable.propertyId)
    : [];

  const policyMap = new Map(policyCounts.map((p) => [p.propertyId, p.count]));

  let bookingStats = {
    total: 0, confirmed: 0, pending: 0, cancelled: 0, completed: 0,
    revenue: 0, avgValue: 0, avgNightly: 0, cancelRate: 0,
    paymentIssues: 0, upcomingCheckIns: 0, upcomingCheckOuts: 0,
  };

  let periodStats = { currentRevenue: 0, previousRevenue: 0, currentBookings: 0, previousBookings: 0 };
  let revenueTrend: Array<{ date: string; revenue: number; bookings: number }> = [];
  let pendingPayouts = 0;
  let pendingPayoutAmount = 0;
  let avgRating = 0;
  let listingsNeedingAttention = 0;

  if (propIds.length > 0) {
    const bookingWhere = inArray(bookingsTable.propertyId, propIds);
    const today = new Date().toISOString().slice(0, 10);

    const [bs] = await db.select({
      total: sql<number>`count(*)::int`,
      confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')::int`,
      pending: sql<number>`count(*) filter (where ${bookingsTable.status} in ('pending', 'held', 'pending_payment'))::int`,
      cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
      completed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'completed')::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      avgValue: sql<number>`coalesce(avg(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      avgNightly: sql<number>`coalesce(avg(${bookingsTable.nightPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      paymentIssues: sql<number>`count(*) filter (where ${bookingsTable.paymentStatus} in ('failed', 'pending') and ${bookingsTable.status} not in ('cancelled', 'expired'))::int`,
      upcomingCheckIns: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed' and ${bookingsTable.checkIn} >= ${today})::int`,
      upcomingCheckOuts: sql<number>`count(*) filter (where ${bookingsTable.status} in ('confirmed', 'completed') and ${bookingsTable.checkOut} >= ${today})::int`,
    }).from(bookingsTable).where(bookingWhere);

    bookingStats = {
      total: bs.total ?? 0,
      confirmed: bs.confirmed ?? 0,
      pending: bs.pending ?? 0,
      cancelled: bs.cancelled ?? 0,
      completed: bs.completed ?? 0,
      revenue: bs.revenue ?? 0,
      avgValue: bs.avgValue ?? 0,
      avgNightly: bs.avgNightly ?? 0,
      cancelRate: (bs.total ?? 0) > 0 ? Math.round(((bs.cancelled ?? 0) / (bs.total ?? 1)) * 100) : 0,
      paymentIssues: bs.paymentIssues ?? 0,
      upcomingCheckIns: bs.upcomingCheckIns ?? 0,
      upcomingCheckOuts: bs.upcomingCheckOuts ?? 0,
    };

    const [ps] = await db.select({
      currentRevenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (
        where ${bookingsTable.status} not in ('cancelled', 'expired')
        and ${bookingsTable.createdAt} >= now() - (${days} || ' days')::interval
      ), 0)::float`,
      previousRevenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (
        where ${bookingsTable.status} not in ('cancelled', 'expired')
        and ${bookingsTable.createdAt} >= now() - (${days * 2} || ' days')::interval
        and ${bookingsTable.createdAt} < now() - (${days} || ' days')::interval
      ), 0)::float`,
      currentBookings: sql<number>`count(*) filter (
        where ${bookingsTable.createdAt} >= now() - (${days} || ' days')::interval
      )::int`,
      previousBookings: sql<number>`count(*) filter (
        where ${bookingsTable.createdAt} >= now() - (${days * 2} || ' days')::interval
        and ${bookingsTable.createdAt} < now() - (${days} || ' days')::interval
      )::int`,
    }).from(bookingsTable).where(bookingWhere);
    periodStats = ps;

    revenueTrend = await db.select({
      date: sql<string>`to_char(date_trunc('day', ${bookingsTable.createdAt}), 'YYYY-MM-DD')`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      bookings: sql<number>`count(*)::int`,
    })
      .from(bookingsTable)
      .where(and(bookingWhere, sql`${bookingsTable.createdAt} >= now() - (${days} || ' days')::interval`))
      .groupBy(sql`date_trunc('day', ${bookingsTable.createdAt})`)
      .orderBy(sql`date_trunc('day', ${bookingsTable.createdAt})`);

    const [payoutStats] = await db.select({
      count: sql<number>`count(*)::int`,
      amount: sql<number>`coalesce(sum(${ownerPayoutsTable.netAmount}), 0)::float`,
    })
      .from(ownerPayoutsTable)
      .where(and(eq(ownerPayoutsTable.ownerId, ownerId), eq(ownerPayoutsTable.status, "pending")));
    pendingPayouts = payoutStats?.count ?? 0;
    pendingPayoutAmount = payoutStats?.amount ?? 0;

    const [ratingRow] = await db.select({
      avg: sql<number>`coalesce(avg(${reviewsTable.rating}), 0)::float`,
    })
      .from(reviewsTable)
      .where(and(inArray(reviewsTable.propertyId, propIds), eq(reviewsTable.status, "approved")));
    avgRating = ratingRow?.avg ?? 0;
  }

  const approvedCount = properties.filter((p) => p.status === "approved").length;
  const occupancyRate = approvedCount > 0
    ? Math.min(95, Math.round(((bookingStats.confirmed + bookingStats.completed) / approvedCount) * 8))
    : 0;

  for (const p of properties) {
    const quality = computeListingQuality({
      description: p.description,
      nameAr: p.nameAr,
      amenities: p.amenities ?? [],
      images: p.images ?? [],
      pricePerNight: p.pricePerNight,
      latitude: p.latitude,
      longitude: p.longitude,
      policyCount: policyMap.get(p.id) ?? 0,
      reviewCount: p.reviewCount,
      rating: p.rating,
      hasRecentBookings: bookingStats.confirmed > 0,
    });
    if (quality.score < 70 || p.images.length < 4 || p.status === "pending") {
      listingsNeedingAttention += 1;
    }
  }

  const actionItems: Array<{
    type: string;
    priority: "critical" | "high" | "medium" | "low";
    count: number;
    href: string;
  }> = [];

  if (bookingStats.pending > 0) {
    actionItems.push({ type: "pending_bookings", priority: "high", count: bookingStats.pending, href: "/owner/bookings?tab=pending" });
  }
  if (bookingStats.upcomingCheckIns > 0) {
    actionItems.push({ type: "upcoming_checkins", priority: "medium", count: bookingStats.upcomingCheckIns, href: "/owner/bookings?tab=upcoming" });
  }
  if (bookingStats.paymentIssues > 0) {
    actionItems.push({ type: "payment_issues", priority: "critical", count: bookingStats.paymentIssues, href: "/owner/bookings?tab=payment_issues" });
  }
  if (properties.filter((p) => p.status === "pending").length > 0) {
    actionItems.push({
      type: "pending_approval",
      priority: "medium",
      count: properties.filter((p) => p.status === "pending").length,
      href: "/owner/properties",
    });
  }
  if (listingsNeedingAttention > 0) {
    actionItems.push({ type: "listing_quality", priority: "medium", count: listingsNeedingAttention, href: "/owner/properties" });
  }
  if (pendingPayouts > 0) {
    actionItems.push({ type: "pending_payouts", priority: "high", count: pendingPayouts, href: "/owner/earnings" });
  }

  const insights: Array<{ key: string; href?: string }> = [];
  if (bookingStats.pending > 0) {
    insights.push({ key: "owner_insight_pending_bookings", href: "/owner/bookings?tab=pending" });
  }
  if (listingsNeedingAttention > 0) {
    insights.push({ key: "owner_insight_listing_quality", href: "/owner/properties" });
  }
  if (bookingStats.cancelRate > 15) {
    insights.push({ key: "owner_insight_cancellation", href: "/owner/reports" });
  }
  if (occupancyRate < 40 && approvedCount > 0) {
    insights.push({ key: "owner_insight_occupancy", href: "/owner/pricing" });
  }
  if (insights.length < 3) {
    insights.push({ key: "owner_insight_weekend", href: "/owner/pricing" });
  }
  if (insights.length < 3) {
    insights.push({ key: "owner_insight_photos", href: "/owner/properties" });
  }

  const healthParts: string[] = [];
  if (bookingStats.pending > 0) healthParts.push(`${bookingStats.pending} pending`);
  if (pendingPayouts > 0) healthParts.push(`${pendingPayouts} payout`);

  res.json({
    owner: { id: owner.id, name: owner.name },
    properties: properties.map((p) => ({ id: p.id, name: p.name, status: p.status })),
    range,
    kpis: {
      totalRevenue: periodStats.currentRevenue,
      revenueChangePct: pctChange(periodStats.currentRevenue, periodStats.previousRevenue),
      confirmedBookings: bookingStats.confirmed,
      bookingsChangePct: pctChange(periodStats.currentBookings, periodStats.previousBookings),
      pendingBookings: bookingStats.pending,
      occupancyRate,
      averageNightlyRate: Math.round(bookingStats.avgNightly * 100) / 100,
      averageBookingValue: Math.round(bookingStats.avgValue * 100) / 100,
      cancellationRate: bookingStats.cancelRate,
      averageRating: Math.round(avgRating * 10) / 10,
      pendingPayouts,
      pendingPayoutAmount,
      listingsNeedingAttention,
    },
    healthSummary: {
      pendingBookings: bookingStats.pending,
      pendingPayouts,
      listingsNeedingAttention,
    },
    actionItems,
    insights: insights.slice(0, 4),
    revenueTrend,
    totals: bookingStats,
  });
});

router.get("/owner/bookings/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [booking] = await db
    .select({
      id: bookingsTable.id,
      propertyId: bookingsTable.propertyId,
      guestName: bookingsTable.guestName,
      guestEmail: bookingsTable.guestEmail,
      guestPhone: bookingsTable.guestPhone,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      guests: bookingsTable.guests,
      nightPrice: bookingsTable.nightPrice,
      numberOfNights: bookingsTable.numberOfNights,
      totalPrice: bookingsTable.totalPrice,
      serviceFee: bookingsTable.serviceFee,
      discountAmount: bookingsTable.discountAmount,
      status: bookingsTable.status,
      paymentStatus: bookingsTable.paymentStatus,
      notes: bookingsTable.notes,
      createdAt: bookingsTable.createdAt,
      propertyName: propertiesTable.name,
      propertyCity: propertiesTable.city,
      ownerId: propertiesTable.ownerId,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(bookingsTable.id, id));

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  if (!isSuperAdmin(req) && booking.ownerId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const commission = booking.serviceFee > 0
    ? booking.serviceFee
    : Math.round(booking.totalPrice * COMMISSION_RATE * 1000) / 1000;
  const ownerPayout = Math.round((booking.totalPrice - commission) * 1000) / 1000;

  const [payout] = await db
    .select()
    .from(ownerPayoutsTable)
    .where(eq(ownerPayoutsTable.bookingId, id));

  const timeline = [
    { type: "created", at: booking.createdAt, label: "owner_tl_created" },
    ...(booking.paymentStatus === "paid" ? [{ type: "paid", at: booking.createdAt, label: "owner_tl_paid" }] : []),
    ...(booking.status === "confirmed" || booking.status === "completed" ? [{ type: "approved", at: booking.createdAt, label: "owner_tl_approved" }] : []),
    ...(payout ? [{ type: "payout", at: payout.createdAt, label: payout.status === "paid" ? "owner_tl_payout_done" : "owner_tl_payout_scheduled" }] : []),
    ...(booking.status === "cancelled" ? [{ type: "cancelled", at: booking.createdAt, label: "owner_tl_cancelled" }] : []),
  ];

  res.json({
    ...booking,
    commission,
    ownerPayout,
    payout: payout ?? null,
    timeline,
  });
});

router.patch("/owner/bookings/:id/notes", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { notes } = req.body as { notes?: string };

  const [existing] = await db
    .select({ id: bookingsTable.id, propertyId: bookingsTable.propertyId })
    .from(bookingsTable)
    .where(eq(bookingsTable.id, id));

  if (!existing) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  if (!(await canManageProperty(req, res, existing.propertyId))) return;

  const [updated] = await db
    .update(bookingsTable)
    .set({ notes: notes ?? null })
    .where(eq(bookingsTable.id, id))
    .returning({ id: bookingsTable.id, notes: bookingsTable.notes });

  res.json(updated);
});

function monthBounds(month: string): { start: string; end: string; days: string[] } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  const days: string[] = [];
  for (let d = 1; d <= last; d++) {
    days.push(`${month}-${String(d).padStart(2, "0")}`);
  }
  return { start: `${month}-01`, end: `${month}-${String(last).padStart(2, "0")}`, days };
}

router.get("/owner/calendar", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  const month = String(req.query.month ?? new Date().toISOString().slice(0, 7));
  const { days } = monthBounds(month);

  const properties = await db
    .select({
      id: propertiesTable.id,
      name: propertiesTable.name,
      pricePerNight: propertiesTable.pricePerNight,
      status: propertiesTable.status,
    })
    .from(propertiesTable)
    .where(
      propertyId
        ? and(eq(propertiesTable.ownerId, ownerId), eq(propertiesTable.id, propertyId))
        : eq(propertiesTable.ownerId, ownerId),
    );

  const propIds = properties.map((p) => p.id);
  if (propIds.length === 0) {
    res.json({ month, properties: [], days: [], bookings: [], blocks: [], stats: { booked: 0, blocked: 0, available: 0, pending: 0 } });
    return;
  }

  const monthStart = `${month}-01`;
  const monthEnd = days[days.length - 1];

  const bookings = await db
    .select({
      id: bookingsTable.id,
      propertyId: bookingsTable.propertyId,
      guestName: bookingsTable.guestName,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      status: bookingsTable.status,
      paymentStatus: bookingsTable.paymentStatus,
      nightPrice: bookingsTable.nightPrice,
      propertyName: propertiesTable.name,
    })
    .from(bookingsTable)
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(and(
      inArray(bookingsTable.propertyId, propIds),
      sql`${bookingsTable.checkOut} > ${monthStart}`,
      sql`${bookingsTable.checkIn} <= ${monthEnd}`,
      sql`${bookingsTable.status} NOT IN ('cancelled', 'expired')`,
    ));

  const blocks = await db
    .select()
    .from(availabilityBlocksTable)
    .where(and(
      inArray(availabilityBlocksTable.propertyId, propIds),
      sql`${availabilityBlocksTable.endDate} >= ${monthStart}`,
      sql`${availabilityBlocksTable.startDate} <= ${monthEnd}`,
    ));

  type DayCell = {
    date: string;
    status: string;
    propertyId?: number;
    propertyName?: string;
    bookingId?: number;
    blockId?: number;
    guestName?: string;
    price?: number;
    note?: string;
  };

  const dayCells: DayCell[] = [];

  for (const date of days) {
    const dayBookings = bookings.filter((b) => b.checkIn <= date && b.checkOut > date);
    const dayBlocks = blocks.filter((bl) => bl.startDate <= date && bl.endDate >= date);

    if (dayBookings.length === 0 && dayBlocks.length === 0) {
      const defaultProp = properties[0];
      dayCells.push({
        date,
        status: "available",
        propertyId: defaultProp?.id,
        price: defaultProp?.pricePerNight,
      });
      continue;
    }

    for (const b of dayBookings) {
      let status = "booked";
      if (["pending", "held", "pending_payment"].includes(b.status)) status = "pending";
      if (b.checkIn === date) status = "check_in";
      if (b.checkOut === date) status = "check_out";
      dayCells.push({
        date,
        status,
        propertyId: b.propertyId,
        propertyName: b.propertyName ?? undefined,
        bookingId: b.id,
        guestName: b.guestName,
        price: b.nightPrice,
      });
    }

    for (const bl of dayBlocks) {
      if (dayBookings.some((b) => b.propertyId === bl.propertyId && b.checkIn <= date && b.checkOut > date)) continue;
      const prop = properties.find((p) => p.id === bl.propertyId);
      dayCells.push({
        date,
        status: bl.blockType === "maintenance" ? "maintenance" : "blocked",
        propertyId: bl.propertyId,
        propertyName: prop?.name,
        blockId: bl.id,
        price: bl.nightlyPrice ?? prop?.pricePerNight,
        note: bl.note ?? undefined,
      });
    }
  }

  const stats = {
    booked: dayCells.filter((d) => d.status === "booked" || d.status === "check_in" || d.status === "check_out").length,
    blocked: dayCells.filter((d) => d.status === "blocked" || d.status === "maintenance").length,
    pending: dayCells.filter((d) => d.status === "pending").length,
    available: dayCells.filter((d) => d.status === "available").length,
  };

  res.json({
    month,
    properties,
    days: dayCells,
    bookings,
    blocks,
    stats,
  });
});

router.post("/owner/calendar/blocks", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const { propertyId, startDate, endDate, blockType, nightlyPrice, note } = req.body as {
    propertyId?: number;
    startDate?: string;
    endDate?: string;
    blockType?: string;
    nightlyPrice?: number;
    note?: string;
  };

  if (!propertyId || !startDate || !endDate) {
    res.status(400).json({ error: "propertyId, startDate, and endDate are required" });
    return;
  }
  if (endDate < startDate) {
    res.status(400).json({ error: "endDate must be on or after startDate" });
    return;
  }
  if (!(await canManageProperty(req, res, propertyId))) return;

  const [created] = await db.insert(availabilityBlocksTable).values({
    propertyId,
    ownerId,
    startDate,
    endDate,
    blockType: blockType ?? "blocked",
    nightlyPrice: nightlyPrice && nightlyPrice > 0 ? nightlyPrice : null,
    note: note ?? null,
  }).returning();

  res.status(201).json(created);
});

router.delete("/owner/calendar/blocks/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [block] = await db.select().from(availabilityBlocksTable).where(eq(availabilityBlocksTable.id, id));
  if (!block) {
    res.status(404).json({ error: "Block not found" });
    return;
  }
  if (!isSuperAdmin(req) && block.ownerId !== resolveOwnerId(req)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(availabilityBlocksTable).where(eq(availabilityBlocksTable.id, id));
  res.json({ ok: true });
});

router.get("/owner/earnings/overview", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  const days = rangeToDays(String(req.query.range ?? "30d"));

  await syncOwnerPayouts();

  const propIds = await getOwnerPropertyIds(ownerId, propertyId);
  const bookingWhere = propIds.length > 0 ? inArray(bookingsTable.propertyId, propIds) : sql`false`;

  const [bookingFin] = propIds.length > 0
    ? await db.select({
      gross: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      commission: sql<number>`coalesce(sum(${bookingsTable.serviceFee}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      discounts: sql<number>`coalesce(sum(${bookingsTable.discountAmount}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      periodGross: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (
        where ${bookingsTable.status} not in ('cancelled', 'expired')
        and ${bookingsTable.createdAt} >= now() - (${days} || ' days')::interval
      ), 0)::float`,
    }).from(bookingsTable).where(bookingWhere)
    : [{ gross: 0, commission: 0, discounts: 0, periodGross: 0 }];

  const gross = bookingFin?.gross ?? 0;
  const commission = (bookingFin?.commission ?? 0) > 0
    ? bookingFin!.commission
    : Math.round(gross * COMMISSION_RATE * 1000) / 1000;

  const payoutWhere = propertyId
    ? and(eq(ownerPayoutsTable.ownerId, ownerId), eq(ownerPayoutsTable.propertyId, propertyId))
    : eq(ownerPayoutsTable.ownerId, ownerId);

  const [payoutFin] = await db.select({
    pendingCount: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} in ('pending', 'approved'))::int`,
    pendingAmount: sql<number>`coalesce(sum(${ownerPayoutsTable.netAmount}) filter (where ${ownerPayoutsTable.status} in ('pending', 'approved')), 0)::float`,
    paidCount: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} = 'paid')::int`,
    paidAmount: sql<number>`coalesce(sum(${ownerPayoutsTable.netAmount}) filter (where ${ownerPayoutsTable.status} = 'paid'), 0)::float`,
    failedCount: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} = 'failed')::int`,
    onHoldCount: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} = 'on_hold')::int`,
  }).from(ownerPayoutsTable).where(payoutWhere);

  const refundFin = propIds.length > 0
    ? await db.select({
      refunds: sql<number>`coalesce(sum(${paymentsTable.amount}) filter (where ${paymentsTable.status} = 'refunded'), 0)::float`,
      refundCount: sql<number>`count(*) filter (where ${paymentsTable.status} = 'refunded')::int`,
    })
      .from(paymentsTable)
      .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
      .where(bookingWhere)
    : [{ refunds: 0, refundCount: 0 }];

  const monthlyTrend = propIds.length > 0
    ? await db.select({
      month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      bookings: sql<number>`count(*)::int`,
    })
      .from(bookingsTable)
      .where(and(bookingWhere, sql`${bookingsTable.createdAt} >= now() - interval '12 months'`))
      .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
      .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    : [];

  const properties = await db
    .select({ id: propertiesTable.id, name: propertiesTable.name })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, ownerId));

  res.json({
    properties,
    kpis: {
      grossBookingValue: gross,
      periodGross: bookingFin?.periodGross ?? 0,
      platformCommission: commission,
      ownerDiscounts: bookingFin?.discounts ?? 0,
      refunds: refundFin[0]?.refunds ?? 0,
      refundCount: refundFin[0]?.refundCount ?? 0,
      netOwnerEarnings: Math.max(0, Math.round((gross - commission - (bookingFin?.discounts ?? 0)) * 1000) / 1000),
      pendingPayouts: payoutFin?.pendingCount ?? 0,
      pendingPayoutAmount: payoutFin?.pendingAmount ?? 0,
      completedPayouts: payoutFin?.paidCount ?? 0,
      completedPayoutAmount: payoutFin?.paidAmount ?? 0,
      failedPayouts: payoutFin?.failedCount ?? 0,
      onHoldPayouts: payoutFin?.onHoldCount ?? 0,
    },
    monthlyTrend,
  });
});

router.get("/owner/earnings/payouts", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const statusFilter = typeof req.query.status === "string" ? req.query.status : "all";
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;

  await syncOwnerPayouts();

  const conditions = [eq(ownerPayoutsTable.ownerId, ownerId)];
  if (statusFilter !== "all") conditions.push(eq(ownerPayoutsTable.status, statusFilter));
  if (propertyId) conditions.push(eq(ownerPayoutsTable.propertyId, propertyId));

  const payouts = await db
    .select({
      id: ownerPayoutsTable.id,
      bookingId: ownerPayoutsTable.bookingId,
      propertyId: ownerPayoutsTable.propertyId,
      grossAmount: ownerPayoutsTable.grossAmount,
      commissionAmount: ownerPayoutsTable.commissionAmount,
      netAmount: ownerPayoutsTable.netAmount,
      status: ownerPayoutsTable.status,
      bankStatus: ownerPayoutsTable.bankStatus,
      payoutDate: ownerPayoutsTable.payoutDate,
      createdAt: ownerPayoutsTable.createdAt,
      propertyName: propertiesTable.name,
      guestName: bookingsTable.guestName,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
    })
    .from(ownerPayoutsTable)
    .innerJoin(propertiesTable, eq(ownerPayoutsTable.propertyId, propertiesTable.id))
    .innerJoin(bookingsTable, eq(ownerPayoutsTable.bookingId, bookingsTable.id))
    .where(and(...conditions))
    .orderBy(desc(ownerPayoutsTable.createdAt))
    .limit(100);

  res.json(payouts);
});

const TASK_TYPES = new Set(["cleaning", "maintenance", "check_in", "check_out", "restocking", "photo_update", "listing_update", "admin_request"]);
const TASK_STATUSES = new Set(["todo", "in_progress", "done", "cancelled"]);
const TASK_PRIORITIES = new Set(["low", "medium", "high"]);

router.get("/owner/tasks", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const statusFilter = typeof req.query.status === "string" ? req.query.status : "all";
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;

  const conditions = [eq(ownerTasksTable.ownerId, ownerId)];
  if (statusFilter !== "all") conditions.push(eq(ownerTasksTable.status, statusFilter));
  if (propertyId) conditions.push(eq(ownerTasksTable.propertyId, propertyId));

  const tasks = await db
    .select({
      id: ownerTasksTable.id,
      title: ownerTasksTable.title,
      taskType: ownerTasksTable.taskType,
      dueDate: ownerTasksTable.dueDate,
      priority: ownerTasksTable.priority,
      status: ownerTasksTable.status,
      assignedTo: ownerTasksTable.assignedTo,
      notes: ownerTasksTable.notes,
      propertyId: ownerTasksTable.propertyId,
      bookingId: ownerTasksTable.bookingId,
      createdAt: ownerTasksTable.createdAt,
      updatedAt: ownerTasksTable.updatedAt,
      propertyName: propertiesTable.name,
    })
    .from(ownerTasksTable)
    .leftJoin(propertiesTable, eq(ownerTasksTable.propertyId, propertiesTable.id))
    .where(and(...conditions))
    .orderBy(desc(ownerTasksTable.updatedAt));

  const [stats] = await db.select({
    total: sql<number>`count(*)::int`,
    todo: sql<number>`count(*) filter (where ${ownerTasksTable.status} = 'todo')::int`,
    inProgress: sql<number>`count(*) filter (where ${ownerTasksTable.status} = 'in_progress')::int`,
    done: sql<number>`count(*) filter (where ${ownerTasksTable.status} = 'done')::int`,
    dueToday: sql<number>`count(*) filter (where ${ownerTasksTable.dueDate} = to_char(current_date, 'YYYY-MM-DD') and ${ownerTasksTable.status} not in ('done', 'cancelled'))::int`,
  }).from(ownerTasksTable).where(eq(ownerTasksTable.ownerId, ownerId));

  res.json({ tasks, stats: stats ?? { total: 0, todo: 0, inProgress: 0, done: 0, dueToday: 0 } });
});

router.post("/owner/tasks", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const { title, taskType, propertyId, bookingId, dueDate, priority, status, assignedTo, notes } = req.body as {
    title?: string;
    taskType?: string;
    propertyId?: number;
    bookingId?: number;
    dueDate?: string;
    priority?: string;
    status?: string;
    assignedTo?: string;
    notes?: string;
  };

  if (!title?.trim()) {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const type = taskType ?? "cleaning";
  if (!TASK_TYPES.has(type)) {
    res.status(400).json({ error: "Invalid task type" });
    return;
  }
  if (propertyId && !(await canManageProperty(req, res, propertyId))) return;
  if (bookingId) {
    const [bk] = await db.select({ propertyId: bookingsTable.propertyId }).from(bookingsTable).where(eq(bookingsTable.id, bookingId));
    if (!bk || !(await canManageProperty(req, res, bk.propertyId))) return;
  }

  const [created] = await db.insert(ownerTasksTable).values({
    ownerId,
    title: title.trim(),
    taskType: type,
    propertyId: propertyId ?? null,
    bookingId: bookingId ?? null,
    dueDate: dueDate ?? null,
    priority: priority && TASK_PRIORITIES.has(priority) ? priority : "medium",
    status: status && TASK_STATUSES.has(status) ? status : "todo",
    assignedTo: assignedTo ?? null,
    notes: notes ?? null,
  }).returning();

  res.status(201).json(created);
});

router.patch("/owner/tasks/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(ownerTasksTable).where(eq(ownerTasksTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const updates: Partial<typeof ownerTasksTable.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.title === "string") updates.title = body.title.trim();
  if (typeof body.taskType === "string" && TASK_TYPES.has(body.taskType)) updates.taskType = body.taskType;
  if (typeof body.dueDate === "string" || body.dueDate === null) updates.dueDate = body.dueDate as string | null;
  if (typeof body.priority === "string" && TASK_PRIORITIES.has(body.priority)) updates.priority = body.priority;
  if (typeof body.status === "string" && TASK_STATUSES.has(body.status)) updates.status = body.status;
  if (typeof body.assignedTo === "string" || body.assignedTo === null) updates.assignedTo = body.assignedTo as string | null;
  if (typeof body.notes === "string" || body.notes === null) updates.notes = body.notes as string | null;

  const [updated] = await db.update(ownerTasksTable).set(updates).where(eq(ownerTasksTable.id, id)).returning();
  res.json(updated);
});

router.delete("/owner/tasks/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(ownerTasksTable).where(eq(ownerTasksTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(ownerTasksTable).where(eq(ownerTasksTable.id, id));
  res.json({ ok: true });
});

router.get("/owner/reviews/overview", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  const needsReply = req.query.needsReply === "true";

  const propIds = await getOwnerPropertyIds(ownerId, propertyId);
  if (propIds.length === 0) {
    res.json({
      stats: { total: 0, avgRating: 0, needingReply: 0, lowRating: 0 },
      distribution: [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: 0 })),
      properties: [],
      reviews: [],
    });
    return;
  }

  const reviewWhere = inArray(reviewsTable.propertyId, propIds);

  const [stats] = await db.select({
    total: sql<number>`count(*)::int`,
    avgRating: sql<number>`coalesce(avg(${reviewsTable.rating}), 0)::float`,
    needingReply: sql<number>`count(*) filter (where ${reviewsTable.ownerReply} is null and ${reviewsTable.status} = 'approved')::int`,
    lowRating: sql<number>`count(*) filter (where ${reviewsTable.rating} <= 2)::int`,
  }).from(reviewsTable).where(and(reviewWhere, eq(reviewsTable.status, "approved")));

  const distribution = await db.select({
    rating: reviewsTable.rating,
    count: sql<number>`count(*)::int`,
  })
    .from(reviewsTable)
    .where(and(reviewWhere, eq(reviewsTable.status, "approved")))
    .groupBy(reviewsTable.rating);

  const distMap = new Map(distribution.map((d) => [d.rating, d.count]));
  const distributionFull = [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: distMap.get(r) ?? 0 }));

  const properties = await db
    .select({ id: propertiesTable.id, name: propertiesTable.name, rating: propertiesTable.rating, reviewCount: propertiesTable.reviewCount })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, ownerId));

  const reviewConditions = [reviewWhere, eq(reviewsTable.status, "approved")];
  if (needsReply) reviewConditions.push(sql`${reviewsTable.ownerReply} IS NULL`);

  const reviews = await db
    .select({
      id: reviewsTable.id,
      propertyId: reviewsTable.propertyId,
      bookingId: reviewsTable.bookingId,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      guestName: reviewsTable.guestName,
      status: reviewsTable.status,
      ownerReply: reviewsTable.ownerReply,
      reportCount: reviewsTable.reportCount,
      createdAt: reviewsTable.createdAt,
      propertyName: propertiesTable.name,
    })
    .from(reviewsTable)
    .innerJoin(propertiesTable, eq(reviewsTable.propertyId, propertiesTable.id))
    .where(and(...reviewConditions))
    .orderBy(desc(reviewsTable.createdAt))
    .limit(100);

  res.json({
    stats: {
      total: stats?.total ?? 0,
      avgRating: Math.round((stats?.avgRating ?? 0) * 10) / 10,
      needingReply: stats?.needingReply ?? 0,
      lowRating: stats?.lowRating ?? 0,
    },
    distribution: distributionFull,
    properties,
    reviews,
  });
});

router.patch("/owner/reviews/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const { ownerReply, report } = req.body as { ownerReply?: string; report?: boolean };

  const [review] = await db
    .select({
      id: reviewsTable.id,
      propertyId: reviewsTable.propertyId,
      ownerId: propertiesTable.ownerId,
      reportCount: reviewsTable.reportCount,
    })
    .from(reviewsTable)
    .innerJoin(propertiesTable, eq(reviewsTable.propertyId, propertiesTable.id))
    .where(eq(reviewsTable.id, id));

  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }
  if (!isSuperAdmin(req) && review.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  if (!report && typeof ownerReply !== "string") {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  const updates: Partial<typeof reviewsTable.$inferInsert> = {};
  if (typeof ownerReply === "string") updates.ownerReply = ownerReply.trim() || null;
  if (report) {
    await db.update(reviewsTable)
      .set({
        reportCount: (review.reportCount ?? 0) + 1,
        status: "reported",
        ...updates,
      })
      .where(eq(reviewsTable.id, id));
    const [updated] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id));
    res.json(updated);
    return;
  }

  const [updated] = await db.update(reviewsTable).set(updates).where(eq(reviewsTable.id, id)).returning();
  res.json(updated);
});

const PRICING_RULE_TYPES = new Set(["weekend", "seasonal", "holiday", "long_stay", "last_minute", "early_bird"]);
const PROMOTION_TYPES = new Set(["percentage", "fixed", "weekend", "weekday_fill", "last_minute", "early_bird", "loyalty"]);

router.get("/owner/pricing/overview", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;

  const properties = await db
    .select({
      id: propertiesTable.id,
      name: propertiesTable.name,
      pricePerNight: propertiesTable.pricePerNight,
      status: propertiesTable.status,
      city: propertiesTable.city,
    })
    .from(propertiesTable)
    .where(
      propertyId
        ? and(eq(propertiesTable.ownerId, ownerId), eq(propertiesTable.id, propertyId))
        : eq(propertiesTable.ownerId, ownerId),
    );

  const propIds = properties.map((p) => p.id);
  const rules = propIds.length > 0
    ? await db.select().from(propertyPricingRulesTable).where(inArray(propertyPricingRulesTable.propertyId, propIds))
    : [];

  const avgBase = properties.length > 0
    ? properties.reduce((s, p) => s + p.pricePerNight, 0) / properties.length
    : 0;

  const missingWeekend = properties.filter(
    (p) => !rules.some((r) => r.propertyId === p.id && r.ruleType === "weekend" && r.active),
  ).length;

  const insights: Array<{ key: string; href?: string }> = [];
  if (missingWeekend > 0) insights.push({ key: "owner_price_insight_weekend", href: "/owner/pricing" });
  if (properties.some((p) => p.pricePerNight <= 0)) insights.push({ key: "owner_price_insight_base", href: "/owner/pricing" });
  if (insights.length < 2) insights.push({ key: "owner_price_insight_seasonal", href: "/owner/pricing" });

  res.json({
    properties,
    rules,
    kpis: {
      propertyCount: properties.length,
      activeRules: rules.filter((r) => r.active).length,
      avgBasePrice: Math.round(avgBase * 100) / 100,
      missingWeekendRules: missingWeekend,
      benchmarkPlaceholder: Math.round(avgBase * 1.08 * 100) / 100,
    },
    insights: insights.slice(0, 3),
  });
});

router.post("/owner/pricing/rules", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const { propertyId, ruleType, label, pricePerNight, discountPercent, minNights, startDate, endDate, daysOfWeek, active } = req.body as {
    propertyId?: number;
    ruleType?: string;
    label?: string;
    pricePerNight?: number;
    discountPercent?: number;
    minNights?: number;
    startDate?: string;
    endDate?: string;
    daysOfWeek?: string;
    active?: boolean;
  };

  if (!propertyId || !(await canManageProperty(req, res, propertyId))) return;
  const type = ruleType ?? "weekend";
  if (!PRICING_RULE_TYPES.has(type)) {
    res.status(400).json({ error: "Invalid rule type" });
    return;
  }
  if (pricePerNight != null && pricePerNight <= 0) {
    res.status(400).json({ error: "pricePerNight must be positive" });
    return;
  }

  const [created] = await db.insert(propertyPricingRulesTable).values({
    propertyId,
    ownerId,
    ruleType: type,
    label: label ?? null,
    pricePerNight: pricePerNight ?? null,
    discountPercent: discountPercent ?? null,
    minNights: minNights && minNights > 0 ? minNights : 1,
    startDate: startDate ?? null,
    endDate: endDate ?? null,
    daysOfWeek: daysOfWeek ?? null,
    active: active !== false,
  }).returning();

  res.status(201).json(created);
});

router.patch("/owner/pricing/rules/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(propertyPricingRulesTable).where(eq(propertyPricingRulesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const updates: Partial<typeof propertyPricingRulesTable.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.label === "string" || body.label === null) updates.label = body.label as string | null;
  if (typeof body.pricePerNight === "number" && body.pricePerNight > 0) updates.pricePerNight = body.pricePerNight;
  if (typeof body.discountPercent === "number") updates.discountPercent = body.discountPercent;
  if (typeof body.minNights === "number" && body.minNights > 0) updates.minNights = body.minNights;
  if (typeof body.startDate === "string" || body.startDate === null) updates.startDate = body.startDate as string | null;
  if (typeof body.endDate === "string" || body.endDate === null) updates.endDate = body.endDate as string | null;
  if (typeof body.daysOfWeek === "string" || body.daysOfWeek === null) updates.daysOfWeek = body.daysOfWeek as string | null;
  if (typeof body.active === "boolean") updates.active = body.active;

  const [updated] = await db.update(propertyPricingRulesTable).set(updates).where(eq(propertyPricingRulesTable.id, id)).returning();
  res.json(updated);
});

router.delete("/owner/pricing/rules/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(propertyPricingRulesTable).where(eq(propertyPricingRulesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(propertyPricingRulesTable).where(eq(propertyPricingRulesTable.id, id));
  res.json({ ok: true });
});

router.patch("/owner/pricing/properties/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const propertyId = Number(req.params.id);
  const { pricePerNight } = req.body as { pricePerNight?: number };
  if (!(await canManageProperty(req, res, propertyId))) return;
  if (pricePerNight == null || pricePerNight <= 0) {
    res.status(400).json({ error: "pricePerNight must be positive" });
    return;
  }
  const [updated] = await db.update(propertiesTable)
    .set({ pricePerNight })
    .where(eq(propertiesTable.id, propertyId))
    .returning({ id: propertiesTable.id, pricePerNight: propertiesTable.pricePerNight });
  res.json(updated);
});

router.get("/owner/promotions/overview", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;

  const conditions = [eq(ownerPromotionsTable.ownerId, ownerId)];
  if (propertyId) conditions.push(eq(ownerPromotionsTable.propertyId, propertyId));

  const promotions = await db
    .select({
      id: ownerPromotionsTable.id,
      title: ownerPromotionsTable.title,
      titleAr: ownerPromotionsTable.titleAr,
      promotionType: ownerPromotionsTable.promotionType,
      discountPercent: ownerPromotionsTable.discountPercent,
      fixedDiscount: ownerPromotionsTable.fixedDiscount,
      startDate: ownerPromotionsTable.startDate,
      endDate: ownerPromotionsTable.endDate,
      minNights: ownerPromotionsTable.minNights,
      maxRedemptions: ownerPromotionsTable.maxRedemptions,
      redemptionCount: ownerPromotionsTable.redemptionCount,
      stackable: ownerPromotionsTable.stackable,
      fundedBy: ownerPromotionsTable.fundedBy,
      active: ownerPromotionsTable.active,
      propertyId: ownerPromotionsTable.propertyId,
      propertyName: propertiesTable.name,
      createdAt: ownerPromotionsTable.createdAt,
    })
    .from(ownerPromotionsTable)
    .innerJoin(propertiesTable, eq(ownerPromotionsTable.propertyId, propertiesTable.id))
    .where(and(...conditions))
    .orderBy(desc(ownerPromotionsTable.createdAt));

  const today = new Date().toISOString().slice(0, 10);
  const active = promotions.filter((p) => p.active && p.startDate <= today && p.endDate >= today);

  const properties = await db
    .select({ id: propertiesTable.id, name: propertiesTable.name })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, ownerId));

  res.json({
    properties,
    promotions,
    kpis: {
      total: promotions.length,
      active: active.length,
      ownerFunded: promotions.filter((p) => p.fundedBy === "owner").length,
      totalRedemptions: promotions.reduce((s, p) => s + (p.redemptionCount ?? 0), 0),
    },
  });
});

router.post("/owner/promotions", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const body = req.body as {
    propertyId?: number;
    title?: string;
    titleAr?: string;
    promotionType?: string;
    discountPercent?: number;
    fixedDiscount?: number;
    startDate?: string;
    endDate?: string;
    minNights?: number;
    maxRedemptions?: number;
    stackable?: boolean;
    fundedBy?: string;
    active?: boolean;
  };

  if (!body.propertyId || !body.title?.trim() || !body.startDate || !body.endDate) {
    res.status(400).json({ error: "propertyId, title, startDate, and endDate are required" });
    return;
  }
  if (!(await canManageProperty(req, res, body.propertyId))) return;
  const type = body.promotionType ?? "percentage";
  if (!PROMOTION_TYPES.has(type)) {
    res.status(400).json({ error: "Invalid promotion type" });
    return;
  }
  if (body.endDate < body.startDate) {
    res.status(400).json({ error: "endDate must be on or after startDate" });
    return;
  }

  const [created] = await db.insert(ownerPromotionsTable).values({
    ownerId,
    propertyId: body.propertyId,
    title: body.title.trim(),
    titleAr: body.titleAr ?? null,
    promotionType: type,
    discountPercent: body.discountPercent ?? null,
    fixedDiscount: body.fixedDiscount ?? null,
    startDate: body.startDate,
    endDate: body.endDate,
    minNights: body.minNights && body.minNights > 0 ? body.minNights : 1,
    maxRedemptions: body.maxRedemptions ?? null,
    stackable: body.stackable === true,
    fundedBy: body.fundedBy === "platform" ? "platform" : "owner",
    active: body.active !== false,
  }).returning();

  res.status(201).json(created);
});

router.patch("/owner/promotions/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(ownerPromotionsTable).where(eq(ownerPromotionsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Promotion not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const updates: Partial<typeof ownerPromotionsTable.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.title === "string") updates.title = body.title.trim();
  if (typeof body.titleAr === "string" || body.titleAr === null) updates.titleAr = body.titleAr as string | null;
  if (typeof body.discountPercent === "number") updates.discountPercent = body.discountPercent;
  if (typeof body.fixedDiscount === "number") updates.fixedDiscount = body.fixedDiscount;
  if (typeof body.startDate === "string") updates.startDate = body.startDate;
  if (typeof body.endDate === "string") updates.endDate = body.endDate;
  if (typeof body.minNights === "number" && body.minNights > 0) updates.minNights = body.minNights;
  if (typeof body.maxRedemptions === "number" || body.maxRedemptions === null) updates.maxRedemptions = body.maxRedemptions as number | null;
  if (typeof body.stackable === "boolean") updates.stackable = body.stackable;
  if (typeof body.active === "boolean") updates.active = body.active;

  const [updated] = await db.update(ownerPromotionsTable).set(updates).where(eq(ownerPromotionsTable.id, id)).returning();
  res.json(updated);
});

router.delete("/owner/promotions/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(ownerPromotionsTable).where(eq(ownerPromotionsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Promotion not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.delete(ownerPromotionsTable).where(eq(ownerPromotionsTable.id, id));
  res.json({ ok: true });
});

const QUICK_REPLY_KEYS = [
  "owner_msg_qr_checkin",
  "owner_msg_qr_location",
  "owner_msg_qr_wifi",
  "owner_msg_qr_rules",
  "owner_msg_qr_late_checkin",
  "owner_msg_qr_thanks",
] as const;

async function bootstrapOwnerThreads(ownerId: number): Promise<void> {
  const [existing] = await db
    .select({ id: ownerMessageThreadsTable.id })
    .from(ownerMessageThreadsTable)
    .where(eq(ownerMessageThreadsTable.ownerId, ownerId))
    .limit(1);
  if (existing) return;

  const propIds = await getOwnerPropertyIds(ownerId);
  if (propIds.length === 0) return;

  const bookings = await db
    .select({
      id: bookingsTable.id,
      userId: bookingsTable.userId,
      guestName: bookingsTable.guestName,
      propertyId: bookingsTable.propertyId,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      status: bookingsTable.status,
      propertyName: propertiesTable.name,
    })
    .from(bookingsTable)
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(and(
      inArray(bookingsTable.propertyId, propIds),
      sql`${bookingsTable.status} not in ('cancelled', 'expired')`,
    ))
    .orderBy(desc(bookingsTable.createdAt))
    .limit(12);

  for (const b of bookings) {
    const [thread] = await db.insert(ownerMessageThreadsTable).values({
      ownerId,
      guestId: b.userId,
      guestName: b.guestName,
      propertyId: b.propertyId,
      bookingId: b.id,
      subject: `Booking #${b.id} — ${b.propertyName}`,
      lastMessagePreview: `Check-in ${b.checkIn}`,
      unreadOwner: b.status === "pending" ? 1 : 0,
    }).returning();

    await db.insert(ownerMessagesTable).values({
      threadId: thread.id,
      senderId: b.userId,
      senderRole: "guest",
      body: `Hello, I have a booking from ${b.checkIn} to ${b.checkOut}. Could you share check-in details?`,
    });
  }
}

async function getOrCreateOwnerSettings(ownerId: number) {
  const [row] = await db.select().from(ownerSettingsTable).where(eq(ownerSettingsTable.ownerId, ownerId));
  if (row) return row;
  const [created] = await db.insert(ownerSettingsTable).values({ ownerId }).returning();
  return created;
}

router.get("/owner/messages/inbox", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  const unreadOnly = req.query.unreadOnly === "true";

  await bootstrapOwnerThreads(ownerId);

  const conditions = [eq(ownerMessageThreadsTable.ownerId, ownerId)];
  if (propertyId) conditions.push(eq(ownerMessageThreadsTable.propertyId, propertyId));
  if (unreadOnly) conditions.push(sql`${ownerMessageThreadsTable.unreadOwner} > 0`);

  const threads = await db
    .select({
      id: ownerMessageThreadsTable.id,
      guestName: ownerMessageThreadsTable.guestName,
      subject: ownerMessageThreadsTable.subject,
      status: ownerMessageThreadsTable.status,
      unreadOwner: ownerMessageThreadsTable.unreadOwner,
      lastMessagePreview: ownerMessageThreadsTable.lastMessagePreview,
      escalated: ownerMessageThreadsTable.escalated,
      bookingId: ownerMessageThreadsTable.bookingId,
      propertyId: ownerMessageThreadsTable.propertyId,
      propertyName: propertiesTable.name,
      lastMessageAt: ownerMessageThreadsTable.lastMessageAt,
    })
    .from(ownerMessageThreadsTable)
    .leftJoin(propertiesTable, eq(ownerMessageThreadsTable.propertyId, propertiesTable.id))
    .where(and(...conditions))
    .orderBy(desc(ownerMessageThreadsTable.lastMessageAt));

  const [stats] = await db.select({
    total: sql<number>`count(*)::int`,
    unread: sql<number>`coalesce(sum(${ownerMessageThreadsTable.unreadOwner}), 0)::int`,
    escalated: sql<number>`count(*) filter (where ${ownerMessageThreadsTable.escalated} = true)::int`,
  }).from(ownerMessageThreadsTable).where(eq(ownerMessageThreadsTable.ownerId, ownerId));

  res.json({
    threads,
    stats: { total: stats?.total ?? 0, unread: stats?.unread ?? 0, escalated: stats?.escalated ?? 0 },
    quickReplies: QUICK_REPLY_KEYS.map((key) => ({ key })),
  });
});

router.get("/owner/messages/threads/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);

  const [thread] = await db
    .select({
      id: ownerMessageThreadsTable.id,
      ownerId: ownerMessageThreadsTable.ownerId,
      guestName: ownerMessageThreadsTable.guestName,
      subject: ownerMessageThreadsTable.subject,
      status: ownerMessageThreadsTable.status,
      internalNotes: ownerMessageThreadsTable.internalNotes,
      escalated: ownerMessageThreadsTable.escalated,
      bookingId: ownerMessageThreadsTable.bookingId,
      propertyId: ownerMessageThreadsTable.propertyId,
      propertyName: propertiesTable.name,
    })
    .from(ownerMessageThreadsTable)
    .leftJoin(propertiesTable, eq(ownerMessageThreadsTable.propertyId, propertiesTable.id))
    .where(eq(ownerMessageThreadsTable.id, id));

  if (!thread) {
    res.status(404).json({ error: "Thread not found" });
    return;
  }
  if (!isSuperAdmin(req) && thread.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const messages = await db
    .select({
      id: ownerMessagesTable.id,
      senderRole: ownerMessagesTable.senderRole,
      body: ownerMessagesTable.body,
      isInternal: ownerMessagesTable.isInternal,
      createdAt: ownerMessagesTable.createdAt,
    })
    .from(ownerMessagesTable)
    .where(eq(ownerMessagesTable.threadId, id))
    .orderBy(ownerMessagesTable.createdAt);

  await db.update(ownerMessageThreadsTable)
    .set({ unreadOwner: 0, updatedAt: new Date() })
    .where(eq(ownerMessageThreadsTable.id, id));

  res.json({ thread, messages, quickReplies: QUICK_REPLY_KEYS.map((key) => ({ key })) });
});

router.post("/owner/messages/threads/:id/messages", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const { body, isInternal } = req.body as { body?: string; isInternal?: boolean };

  if (!body?.trim()) {
    res.status(400).json({ error: "Message body is required" });
    return;
  }

  const [thread] = await db.select().from(ownerMessageThreadsTable).where(eq(ownerMessageThreadsTable.id, id));
  if (!thread) {
    res.status(404).json({ error: "Thread not found" });
    return;
  }
  if (!isSuperAdmin(req) && thread.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [msg] = await db.insert(ownerMessagesTable).values({
    threadId: id,
    senderId: currentUserId(req),
    senderRole: "owner",
    body: body.trim(),
    isInternal: isInternal === true,
  }).returning();

  if (!isInternal) {
    await db.update(ownerMessageThreadsTable)
      .set({
        lastMessagePreview: body.trim().slice(0, 120),
        lastMessageAt: new Date(),
        updatedAt: new Date(),
        status: "open",
      })
      .where(eq(ownerMessageThreadsTable.id, id));
  } else {
    await db.update(ownerMessageThreadsTable)
      .set({ internalNotes: body.trim(), updatedAt: new Date() })
      .where(eq(ownerMessageThreadsTable.id, id));
  }

  res.status(201).json(msg);
});

router.patch("/owner/messages/threads/:id", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const { internalNotes, escalate } = req.body as { internalNotes?: string; escalate?: boolean };

  const [thread] = await db.select().from(ownerMessageThreadsTable).where(eq(ownerMessageThreadsTable.id, id));
  if (!thread) {
    res.status(404).json({ error: "Thread not found" });
    return;
  }
  if (!isSuperAdmin(req) && thread.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const updates: Partial<typeof ownerMessageThreadsTable.$inferInsert> = { updatedAt: new Date() };
  if (typeof internalNotes === "string") updates.internalNotes = internalNotes.trim() || null;

  if (escalate && !thread.escalated) {
    const ticketNum = `OWN-${Date.now().toString(36).toUpperCase()}`;
    await db.insert(supportTicketsTable).values({
      ticketNumber: ticketNum,
      type: "owner_escalation",
      priority: "medium",
      status: "open",
      ownerId: thread.ownerId,
      customerId: thread.guestId,
      propertyId: thread.propertyId,
      bookingId: thread.bookingId,
      subject: `Owner escalation: ${thread.subject}`,
      description: thread.lastMessagePreview ?? "Owner requested admin support for guest conversation.",
      internalNotes: thread.internalNotes,
    });
    updates.escalated = true;
    updates.status = "escalated";
  }

  const [updated] = await db.update(ownerMessageThreadsTable).set(updates).where(eq(ownerMessageThreadsTable.id, id)).returning();
  res.json(updated);
});

router.get("/owner/reports/overview", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  const range = String(req.query.range ?? "90d");
  const days = rangeToDays(range);

  const propIds = await getOwnerPropertyIds(ownerId, propertyId);
  const properties = await db
    .select({ id: propertiesTable.id, name: propertiesTable.name })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, ownerId));

  if (propIds.length === 0) {
    res.json({
      properties,
      range,
      kpis: { totalRevenue: 0, totalBookings: 0, occupancyRate: 0, avgNightlyRate: 0, cancellationRate: 0, avgRating: 0 },
      revenueByMonth: [],
      bookingsByProperty: [],
      occupancyTrend: [],
      cancellationTrend: [],
      avgNightlyTrend: [],
      reviewScoreTrend: [],
      promotionPerformance: [],
      topProperties: [],
      lowProperties: [],
      exportReady: { csv: true, pdf: false },
    });
    return;
  }

  const bookingWhere = and(
    inArray(bookingsTable.propertyId, propIds),
    sql`${bookingsTable.createdAt} >= now() - (${days} || ' days')::interval`,
  );

  const [kpis] = await db.select({
    totalRevenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    totalBookings: sql<number>`count(*)::int`,
    cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
    avgNightly: sql<number>`coalesce(avg(${bookingsTable.nightPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    confirmedNights: sql<number>`coalesce(sum(${bookingsTable.numberOfNights}) filter (where ${bookingsTable.status} in ('confirmed', 'completed')), 0)::int`,
  }).from(bookingsTable).where(bookingWhere);

  const revenueByMonth = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
    revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    bookings: sql<number>`count(*)::int`,
  })
    .from(bookingsTable)
    .where(bookingWhere)
    .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt})`);

  const bookingsByProperty = await db.select({
    propertyId: bookingsTable.propertyId,
    propertyName: propertiesTable.name,
    bookings: sql<number>`count(*)::int`,
    revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
  })
    .from(bookingsTable)
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(bookingWhere)
    .groupBy(bookingsTable.propertyId, propertiesTable.name)
    .orderBy(desc(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)`));

  const occupancyTrend = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
    nights: sql<number>`coalesce(sum(${bookingsTable.numberOfNights}) filter (where ${bookingsTable.status} in ('confirmed', 'completed')), 0)::int`,
    bookings: sql<number>`count(*) filter (where ${bookingsTable.status} in ('confirmed', 'completed'))::int`,
  })
    .from(bookingsTable)
    .where(bookingWhere)
    .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt})`);

  const cancellationTrend = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
    cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
    total: sql<number>`count(*)::int`,
  })
    .from(bookingsTable)
    .where(bookingWhere)
    .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt})`);

  const avgNightlyTrend = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
    avgNightly: sql<number>`coalesce(avg(${bookingsTable.nightPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
  })
    .from(bookingsTable)
    .where(bookingWhere)
    .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt})`);

  const reviewScoreTrend = propIds.length > 0
    ? await db.select({
      month: sql<string>`to_char(date_trunc('month', ${reviewsTable.createdAt}), 'YYYY-MM')`,
      avgRating: sql<number>`coalesce(avg(${reviewsTable.rating}), 0)::float`,
      count: sql<number>`count(*)::int`,
    })
      .from(reviewsTable)
      .where(and(inArray(reviewsTable.propertyId, propIds), sql`${reviewsTable.createdAt} >= now() - (${days} || ' days')::interval`))
      .groupBy(sql`date_trunc('month', ${reviewsTable.createdAt})`)
      .orderBy(sql`date_trunc('month', ${reviewsTable.createdAt})`)
    : [];

  const promotionPerformance = await db
    .select({
      id: ownerPromotionsTable.id,
      title: ownerPromotionsTable.title,
      propertyName: propertiesTable.name,
      redemptionCount: ownerPromotionsTable.redemptionCount,
      discountPercent: ownerPromotionsTable.discountPercent,
      active: ownerPromotionsTable.active,
    })
    .from(ownerPromotionsTable)
    .innerJoin(propertiesTable, eq(ownerPromotionsTable.propertyId, propertiesTable.id))
    .where(eq(ownerPromotionsTable.ownerId, ownerId))
    .orderBy(desc(ownerPromotionsTable.redemptionCount))
    .limit(10);

  const [ratingRow] = await db.select({
    avg: sql<number>`coalesce(avg(${reviewsTable.rating}), 0)::float`,
  }).from(reviewsTable).where(and(inArray(reviewsTable.propertyId, propIds), eq(reviewsTable.status, "approved")));

  const total = kpis?.totalBookings ?? 0;
  const cancelled = kpis?.cancelled ?? 0;
  const propCount = properties.length || 1;
  const occupancyRate = Math.min(95, Math.round(((kpis?.confirmedNights ?? 0) / (propCount * Math.max(1, Math.round(days / 30) * 30))) * 100));

  const sorted = [...bookingsByProperty];
  const topProperties = sorted.slice(0, 5);
  const lowProperties = [...sorted].sort((a, b) => a.revenue - b.revenue).slice(0, 5);

  res.json({
    properties,
    range,
    kpis: {
      totalRevenue: Math.round((kpis?.totalRevenue ?? 0) * 100) / 100,
      totalBookings: total,
      occupancyRate,
      avgNightlyRate: Math.round((kpis?.avgNightly ?? 0) * 100) / 100,
      cancellationRate: total > 0 ? Math.round((cancelled / total) * 100) : 0,
      avgRating: Math.round((ratingRow?.avg ?? 0) * 10) / 10,
    },
    revenueByMonth,
    bookingsByProperty,
    occupancyTrend,
    cancellationTrend,
    avgNightlyTrend,
    reviewScoreTrend,
    promotionPerformance,
    topProperties,
    lowProperties,
    exportReady: { csv: true, pdf: false },
  });
});

router.get("/owner/settings", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const [user] = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      avatarUrl: usersTable.avatarUrl,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.id, ownerId));

  if (!user) {
    res.status(404).json({ error: "Owner not found" });
    return;
  }

  const settings = await getOrCreateOwnerSettings(ownerId);
  const propertyCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, ownerId));

  res.json({
    profile: user,
    settings,
    meta: { propertyCount: propertyCount[0]?.count ?? 0, teamPlaceholder: true, pdfExport: false },
  });
});

router.patch("/owner/settings", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  if (!isSuperAdmin(req) && currentUserId(req) !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const profileFields: Partial<typeof usersTable.$inferInsert> = {};
  if (typeof body.name === "string" && body.name.trim()) profileFields.name = body.name.trim();
  if (typeof body.phone === "string" || body.phone === null) profileFields.phone = body.phone as string | null;

  if (Object.keys(profileFields).length > 0) {
    await db.update(usersTable).set(profileFields).where(eq(usersTable.id, ownerId));
  }

  await getOrCreateOwnerSettings(ownerId);
  const settingsUpdates: Partial<typeof ownerSettingsTable.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.businessName === "string" || body.businessName === null) settingsUpdates.businessName = body.businessName as string | null;
  if (typeof body.businessPhone === "string" || body.businessPhone === null) settingsUpdates.businessPhone = body.businessPhone as string | null;
  if (typeof body.businessEmail === "string" || body.businessEmail === null) settingsUpdates.businessEmail = body.businessEmail as string | null;
  if (typeof body.payoutMethod === "string") settingsUpdates.payoutMethod = body.payoutMethod;
  if (typeof body.payoutDetails === "string" || body.payoutDetails === null) settingsUpdates.payoutDetails = body.payoutDetails as string | null;
  if (body.preferredLanguage === "en" || body.preferredLanguage === "ar") settingsUpdates.preferredLanguage = body.preferredLanguage;
  if (typeof body.defaultCheckInInstructions === "string" || body.defaultCheckInInstructions === null) {
    settingsUpdates.defaultCheckInInstructions = body.defaultCheckInInstructions as string | null;
  }
  if (typeof body.defaultCancellationPolicy === "string" || body.defaultCancellationPolicy === null) {
    settingsUpdates.defaultCancellationPolicy = body.defaultCancellationPolicy as string | null;
  }
  if (typeof body.teamMembersNote === "string" || body.teamMembersNote === null) settingsUpdates.teamMembersNote = body.teamMembersNote as string | null;
  if (typeof body.notifyNewBooking === "boolean") settingsUpdates.notifyNewBooking = body.notifyNewBooking;
  if (typeof body.notifyBookingCancelled === "boolean") settingsUpdates.notifyBookingCancelled = body.notifyBookingCancelled;
  if (typeof body.notifyPayment === "boolean") settingsUpdates.notifyPayment = body.notifyPayment;
  if (typeof body.notifyCheckIn === "boolean") settingsUpdates.notifyCheckIn = body.notifyCheckIn;
  if (typeof body.notifyCheckOut === "boolean") settingsUpdates.notifyCheckOut = body.notifyCheckOut;
  if (typeof body.notifyMessages === "boolean") settingsUpdates.notifyMessages = body.notifyMessages;
  if (typeof body.notifyReviews === "boolean") settingsUpdates.notifyReviews = body.notifyReviews;
  if (typeof body.notifyPayouts === "boolean") settingsUpdates.notifyPayouts = body.notifyPayouts;
  if (typeof body.notifyAdmin === "boolean") settingsUpdates.notifyAdmin = body.notifyAdmin;

  const [updatedSettings] = await db.update(ownerSettingsTable)
    .set(settingsUpdates)
    .where(eq(ownerSettingsTable.ownerId, ownerId))
    .returning();

  const [user] = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      avatarUrl: usersTable.avatarUrl,
    })
    .from(usersTable)
    .where(eq(usersTable.id, ownerId));

  res.json({ profile: user, settings: updatedSettings });
});

router.get("/owner/notifications", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const notifications = await listOwnerNotifications(ownerId);
  const unread = notifications.filter((n) => !n.read).length;
  res.json({ notifications, unread });
});

router.patch("/owner/notifications/:id/read", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  const id = Number(req.params.id);
  const [existing] = await db.select().from(ownerNotificationsTable).where(eq(ownerNotificationsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }
  if (!isSuperAdmin(req) && existing.ownerId !== ownerId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const [updated] = await db.update(ownerNotificationsTable).set({ read: true }).where(eq(ownerNotificationsTable.id, id)).returning();
  res.json(updated);
});

router.patch("/owner/notifications/read-all", requireAuth, requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const ownerId = resolveOwnerId(req);
  await db.update(ownerNotificationsTable).set({ read: true }).where(and(eq(ownerNotificationsTable.ownerId, ownerId), eq(ownerNotificationsTable.read, false)));
  res.json({ ok: true });
});

export default router;
