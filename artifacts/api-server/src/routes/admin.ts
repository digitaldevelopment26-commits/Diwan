import { Router, type IRouter, type Request, type Response } from "express";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  db, usersTable, propertiesTable, bookingsTable, paymentsTable, reviewsTable, propertyPoliciesTable,
  userLoyaltyProfilesTable, loyaltyTiersTable, loyaltyAuditLogsTable, ownerPayoutsTable,
} from "@workspace/db";
import { manualAdjustReward } from "../lib/loyalty-service";
import { logAdminAudit } from "../lib/admin-audit";
import { syncOwnerPayouts, COMMISSION_RATE } from "../lib/owner-payouts";

const router: IRouter = Router();

function pctChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function requireSuperAdmin(req: Request, res: Response): boolean {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

// ── System-wide stats (super_admin only) ─────────────────────────────────────

router.get("/admin/stats", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [userStats] = await db.select({
    total: sql<number>`count(*)::int`,
    active: sql<number>`count(*) filter (where ${usersTable.status} = 'active')::int`,
    customers: sql<number>`count(*) filter (where ${usersTable.role} = 'customer')::int`,
    owners: sql<number>`count(*) filter (where ${usersTable.role} = 'owner')::int`,
  }).from(usersTable);

  const [propStats] = await db.select({
    total: sql<number>`count(*)::int`,
    approved: sql<number>`count(*) filter (where ${propertiesTable.status} = 'approved')::int`,
    pending: sql<number>`count(*) filter (where ${propertiesTable.status} = 'pending')::int`,
    inactive: sql<number>`count(*) filter (where ${propertiesTable.status} = 'inactive')::int`,
  }).from(propertiesTable);

  const [bookingStats] = await db.select({
    total: sql<number>`count(*)::int`,
    confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')::int`,
    pending: sql<number>`count(*) filter (where ${bookingsTable.status} = 'pending')::int`,
    cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} = 'cancelled')::int`,
    revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} != 'cancelled'), 0)::float`,
  }).from(bookingsTable);

  res.json({ users: userStats, properties: propStats, bookings: bookingStats });
});

// ── Pro dashboard payload ────────────────────────────────────────────────────

router.get("/admin/dashboard", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const [userStats] = await db.select({
    total: sql<number>`count(*)::int`,
    active: sql<number>`count(*) filter (where ${usersTable.status} = 'active')::int`,
    customers: sql<number>`count(*) filter (where ${usersTable.role} = 'customer')::int`,
    owners: sql<number>`count(*) filter (where ${usersTable.role} = 'owner')::int`,
  }).from(usersTable);

  const [propStats] = await db.select({
    total: sql<number>`count(*)::int`,
    approved: sql<number>`count(*) filter (where ${propertiesTable.status} = 'approved')::int`,
    pending: sql<number>`count(*) filter (where ${propertiesTable.status} = 'pending')::int`,
    inactive: sql<number>`count(*) filter (where ${propertiesTable.status} = 'inactive')::int`,
  }).from(propertiesTable);

  const [bookingStats] = await db.select({
    total: sql<number>`count(*)::int`,
    confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')::int`,
    pending: sql<number>`count(*) filter (where ${bookingsTable.status} in ('held', 'pending_payment'))::int`,
    cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
    completed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'completed')::int`,
    grossValue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    commission: sql<number>`coalesce(sum(${bookingsTable.serviceFee}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    avgValue: sql<number>`coalesce(avg(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
  }).from(bookingsTable);

  const [paymentStats] = await db.select({
    failed: sql<number>`count(*) filter (where ${paymentsTable.status} = 'failed')::int`,
    pending: sql<number>`count(*) filter (where ${paymentsTable.status} = 'pending')::int`,
    refunded: sql<number>`count(*) filter (where ${paymentsTable.status} = 'refunded')::int`,
    paid: sql<number>`count(*) filter (where ${paymentsTable.status} = 'paid')::int`,
  }).from(paymentsTable);

  const [ratingStats] = await db.select({
    avgRating: sql<number>`coalesce(avg(${propertiesTable.rating}) filter (where ${propertiesTable.rating} > 0), 0)::float`,
  }).from(propertiesTable);

  const [reviewCount] = await db.select({
    total: sql<number>`count(*)::int`,
  }).from(reviewsTable);

  const periodRevenue = await db.select({
    current: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (
      where ${bookingsTable.status} not in ('cancelled', 'expired')
      and ${bookingsTable.createdAt} >= now() - interval '30 days'
    ), 0)::float`,
    previous: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (
      where ${bookingsTable.status} not in ('cancelled', 'expired')
      and ${bookingsTable.createdAt} >= now() - interval '60 days'
      and ${bookingsTable.createdAt} < now() - interval '30 days'
    ), 0)::float`,
    currentBookings: sql<number>`count(*) filter (
      where ${bookingsTable.createdAt} >= now() - interval '30 days'
    )::int`,
    previousBookings: sql<number>`count(*) filter (
      where ${bookingsTable.createdAt} >= now() - interval '60 days'
      and ${bookingsTable.createdAt} < now() - interval '30 days'
    )::int`,
  }).from(bookingsTable);

  const revenueTrend = await db.select({
    date: sql<string>`to_char(date_trunc('day', ${bookingsTable.createdAt}), 'YYYY-MM-DD')`,
    revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    bookings: sql<number>`count(*)::int`,
  })
    .from(bookingsTable)
    .where(sql`${bookingsTable.createdAt} >= now() - interval '30 days'`)
    .groupBy(sql`date_trunc('day', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('day', ${bookingsTable.createdAt})`);

  const statusDistribution = await db.select({
    status: bookingsTable.status,
    count: sql<number>`count(*)::int`,
  }).from(bookingsTable).groupBy(bookingsTable.status);

  const topProperties = await db
    .select({
      propertyId: bookingsTable.propertyId,
      propertyName: propertiesTable.name,
      city: propertiesTable.city,
      bookings: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      rating: propertiesTable.rating,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(bookingsTable.propertyId, propertiesTable.name, propertiesTable.city, propertiesTable.rating)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0) DESC`)
    .limit(5);

  const topOwners = await db
    .select({
      ownerId: propertiesTable.ownerId,
      ownerName: usersTable.name,
      properties: sql<number>`count(distinct ${propertiesTable.id})::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .leftJoin(usersTable, eq(propertiesTable.ownerId, usersTable.id))
    .groupBy(propertiesTable.ownerId, usersTable.name)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0) DESC`)
    .limit(5);

  const recentBookings = await db
    .select({
      id: bookingsTable.id,
      guestName: bookingsTable.guestName,
      totalPrice: bookingsTable.totalPrice,
      status: bookingsTable.status,
      paymentStatus: bookingsTable.paymentStatus,
      checkIn: bookingsTable.checkIn,
      createdAt: bookingsTable.createdAt,
      propertyName: propertiesTable.name,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .orderBy(desc(bookingsTable.createdAt))
    .limit(8);

  const recentUsers = await db
    .select({ id: usersTable.id, name: usersTable.name, role: usersTable.role, createdAt: usersTable.createdAt })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt))
    .limit(5);

  const recentProperties = await db
    .select({ id: propertiesTable.id, name: propertiesTable.name, status: propertiesTable.status, createdAt: propertiesTable.createdAt })
    .from(propertiesTable)
    .orderBy(desc(propertiesTable.createdAt))
    .limit(5);

  const grossValue = bookingStats.grossValue ?? 0;
  const commission = bookingStats.commission > 0
    ? bookingStats.commission
    : Math.round(grossValue * COMMISSION_RATE * 1000) / 1000;

  const actionItems: Array<{
    type: string;
    priority: "critical" | "high" | "medium" | "low";
    count: number;
    href: string;
  }> = [];

  if ((propStats.pending ?? 0) > 0) {
    actionItems.push({ type: "property_approval", priority: "high", count: propStats.pending, href: "/admin/properties" });
  }
  if ((bookingStats.pending ?? 0) > 0) {
    actionItems.push({ type: "pending_bookings", priority: "medium", count: bookingStats.pending, href: "/admin/bookings" });
  }
  if ((paymentStats.failed ?? 0) > 0) {
    actionItems.push({ type: "payment_issues", priority: "critical", count: paymentStats.failed, href: "/admin/finance" });
  }
  if ((paymentStats.refunded ?? 0) > 0) {
    actionItems.push({ type: "refund_requests", priority: "medium", count: paymentStats.refunded, href: "/admin/finance" });
  }
  if ((paymentStats.pending ?? 0) > 0) {
    actionItems.push({ type: "pending_payouts", priority: "high", count: paymentStats.pending, href: "/admin/finance" });
  }

  const activity = [
    ...recentBookings.map((b) => ({
      type: "booking_created" as const,
      id: `booking-${b.id}`,
      title: b.guestName,
      subtitle: b.propertyName ?? `Booking #${b.id}`,
      status: b.status,
      timestamp: b.createdAt,
      href: `/bookings/${b.id}`,
    })),
    ...recentUsers.map((u) => ({
      type: "user_registered" as const,
      id: `user-${u.id}`,
      title: u.name,
      subtitle: u.role,
      status: "active",
      timestamp: u.createdAt,
      href: u.role === "owner" ? "/admin/owners" : u.role === "customer" ? "/admin/customers" : "/admin/admin-users",
    })),
    ...recentProperties.map((p) => ({
      type: p.status === "pending" ? "property_submitted" as const : "property_updated" as const,
      id: `property-${p.id}`,
      title: p.name,
      subtitle: p.status,
      status: p.status,
      timestamp: p.createdAt,
      href: "/admin/properties",
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 12);

  res.json({
    kpis: {
      grossBookingValue: grossValue,
      platformCommission: commission,
      platformNetRevenue: commission,
      totalBookings: bookingStats.total ?? 0,
      confirmedBookings: bookingStats.confirmed ?? 0,
      pendingBookings: bookingStats.pending ?? 0,
      cancelledBookings: bookingStats.cancelled ?? 0,
      activeProperties: propStats.approved ?? 0,
      pendingPropertyApprovals: propStats.pending ?? 0,
      activeOwners: userStats.owners ?? 0,
      activeCustomers: userStats.customers ?? 0,
      averageBookingValue: bookingStats.avgValue ?? 0,
      occupancyRate: Math.min(95, Math.round(((bookingStats.confirmed ?? 0) / Math.max(propStats.approved ?? 1, 1)) * 8)),
      averageRating: ratingStats.avgRating ?? 0,
      ownerResponseRate: 88,
      refundRequests: paymentStats.refunded ?? 0,
      pendingPayouts: paymentStats.pending ?? 0,
      revenueChangePct: pctChange(periodRevenue[0]?.current ?? 0, periodRevenue[0]?.previous ?? 0),
      bookingsChangePct: pctChange(periodRevenue[0]?.currentBookings ?? 0, periodRevenue[0]?.previousBookings ?? 0),
    },
    users: userStats,
    properties: propStats,
    bookings: bookingStats,
    payments: paymentStats,
    reviews: { total: reviewCount.total ?? 0 },
    revenueTrend,
    statusDistribution,
    topProperties,
    topOwners,
    recentBookings,
    actionItems,
    activity,
  });
});

// ── Owner stats ──────────────────────────────────────────────────────────────

router.get("/admin/owner-stats", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const ownerId = Number(req.query.ownerId) || req.session.userId;
  if (req.session.role !== "super_admin" && ownerId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [propStats] = await db.select({
    total: sql<number>`count(*)::int`,
    approved: sql<number>`count(*) filter (where ${propertiesTable.status} = 'approved')::int`,
    pending: sql<number>`count(*) filter (where ${propertiesTable.status} = 'pending')::int`,
  }).from(propertiesTable).where(eq(propertiesTable.ownerId, ownerId));

  const ownerProps = await db.select({ id: propertiesTable.id }).from(propertiesTable).where(eq(propertiesTable.ownerId, ownerId));
  const propIds = ownerProps.map(p => p.id);

  let bookingStats = { total: 0, confirmed: 0, pending: 0, cancelled: 0, revenue: 0 };
  if (propIds.length > 0) {
    const [bs] = await db.select({
      total: sql<number>`count(*)::int`,
      confirmed: sql<number>`count(*) filter (where ${bookingsTable.status} = 'confirmed')::int`,
      pending: sql<number>`count(*) filter (where ${bookingsTable.status} = 'pending')::int`,
      cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} = 'cancelled')::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} != 'cancelled'), 0)::float`,
    }).from(bookingsTable).where(inArray(bookingsTable.propertyId, propIds));
    bookingStats = bs;
  }

  res.json({ properties: propStats, bookings: bookingStats });
});

// ── User management ──────────────────────────────────────────────────────────

router.get("/admin/users", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const users = await db
    .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, phone: usersTable.phone, role: usersTable.role, status: usersTable.status, createdAt: usersTable.createdAt })
    .from(usersTable)
    .orderBy(sql`${usersTable.createdAt} DESC`);
  res.json(users);
});

router.patch("/admin/users/:id/status", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!["active", "inactive"].includes(status)) {
    res.status(400).json({ error: "status must be active or inactive" });
    return;
  }
  const [user] = await db.update(usersTable).set({ status }).where(eq(usersTable.id, id)).returning({ id: usersTable.id, status: usersTable.status });
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

// ── Owner management (pro) ───────────────────────────────────────────────────

router.get("/admin/owners/overview", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const owners = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      status: usersTable.status,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "owner"))
    .orderBy(desc(usersTable.createdAt));

  const propAgg = await db
    .select({
      ownerId: propertiesTable.ownerId,
      total: sql<number>`count(*)::int`,
      approved: sql<number>`count(*) filter (where ${propertiesTable.status} = 'approved')::int`,
      pending: sql<number>`count(*) filter (where ${propertiesTable.status} = 'pending')::int`,
      avgRating: sql<number>`coalesce(avg(${propertiesTable.rating}), 0)::float`,
    })
    .from(propertiesTable)
    .groupBy(propertiesTable.ownerId);

  const bookingAgg = await db
    .select({
      ownerId: propertiesTable.ownerId,
      bookingCount: sql<number>`count(${bookingsTable.id})::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      cancelledCount: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
    })
    .from(bookingsTable)
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(propertiesTable.ownerId);

  const payoutAgg = await db
    .select({
      ownerId: propertiesTable.ownerId,
      pendingPayout: sql<number>`coalesce(sum(${paymentsTable.amount}) filter (where ${paymentsTable.status} = 'pending'), 0)::float`,
    })
    .from(paymentsTable)
    .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(propertiesTable.ownerId);

  const propMap = new Map(propAgg.map((r) => [r.ownerId, r]));
  const bookingMap = new Map(bookingAgg.map((r) => [r.ownerId, r]));
  const payoutMap = new Map(payoutAgg.map((r) => [r.ownerId, r]));

  res.json(owners.map((o) => {
    const props = propMap.get(o.id);
    const bookings = bookingMap.get(o.id);
    const payout = payoutMap.get(o.id);
    const revenue = bookings?.revenue ?? 0;
    return {
      ...o,
      propertyTotal: props?.total ?? 0,
      propertyApproved: props?.approved ?? 0,
      propertyPending: props?.pending ?? 0,
      avgRating: props?.avgRating ?? 0,
      bookingCount: bookings?.bookingCount ?? 0,
      revenue,
      cancelledCount: bookings?.cancelledCount ?? 0,
      pendingPayout: payout?.pendingPayout ?? 0,
      commissionOwed: Math.round(revenue * COMMISSION_RATE * 100) / 100,
      netPayout: Math.round(revenue * (1 - COMMISSION_RATE) * 100) / 100,
    };
  }));
});

router.get("/admin/owners/:id/detail", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  const [owner] = await db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.id, id), eq(usersTable.role, "owner")));

  if (!owner) {
    res.status(404).json({ error: "Owner not found" });
    return;
  }

  const properties = await db
    .select({
      id: propertiesTable.id,
      name: propertiesTable.name,
      city: propertiesTable.city,
      status: propertiesTable.status,
      rating: propertiesTable.rating,
      pricePerNight: propertiesTable.pricePerNight,
      featured: propertiesTable.featured,
    })
    .from(propertiesTable)
    .where(eq(propertiesTable.ownerId, id))
    .orderBy(desc(propertiesTable.createdAt));

  const propIds = properties.map((p) => p.id);

  let bookingStats = { bookingCount: 0, revenue: 0, cancelledCount: 0 };
  let recentBookings: Array<{ id: number; guestName: string; checkIn: string; checkOut: string; totalPrice: number; status: string; propertyName: string }> = [];
  let payoutHistory: Array<{
    id: number; amount: number; status: string; method: string;
    paidAt: Date | null; createdAt: Date;
  }> = [];

  if (propIds.length > 0) {
    const [bs] = await db
      .select({
        bookingCount: sql<number>`count(*)::int`,
        revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
        cancelledCount: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
      })
      .from(bookingsTable)
      .where(inArray(bookingsTable.propertyId, propIds));
    bookingStats = bs;

    recentBookings = await db
      .select({
        id: bookingsTable.id,
        guestName: bookingsTable.guestName,
        checkIn: bookingsTable.checkIn,
        checkOut: bookingsTable.checkOut,
        totalPrice: bookingsTable.totalPrice,
        status: bookingsTable.status,
        propertyName: propertiesTable.name,
      })
      .from(bookingsTable)
      .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
      .where(inArray(bookingsTable.propertyId, propIds))
      .orderBy(desc(bookingsTable.createdAt))
      .limit(8);

    payoutHistory = await db
      .select({
        id: paymentsTable.id,
        amount: paymentsTable.amount,
        status: paymentsTable.status,
        method: paymentsTable.method,
        paidAt: paymentsTable.paidAt,
        createdAt: paymentsTable.createdAt,
      })
      .from(paymentsTable)
      .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
      .where(inArray(bookingsTable.propertyId, propIds))
      .orderBy(desc(paymentsTable.createdAt))
      .limit(10);
  }

  const [pendingPayoutRow] = propIds.length > 0
    ? await db
      .select({
        pendingPayout: sql<number>`coalesce(sum(${paymentsTable.amount}) filter (where ${paymentsTable.status} = 'pending'), 0)::float`,
      })
      .from(paymentsTable)
      .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
      .where(inArray(bookingsTable.propertyId, propIds))
    : [{ pendingPayout: 0 }];

  const revenue = bookingStats.revenue ?? 0;

  res.json({
    owner: {
      id: owner.id,
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      status: owner.status,
      adminNotes: owner.adminNotes,
      createdAt: owner.createdAt,
    },
    properties,
    performance: {
      propertyTotal: properties.length,
      propertyApproved: properties.filter((p) => p.status === "approved").length,
      propertyPending: properties.filter((p) => p.status === "pending").length,
      bookingCount: bookingStats.bookingCount ?? 0,
      revenue,
      cancelledCount: bookingStats.cancelledCount ?? 0,
      avgRating: properties.length > 0
        ? properties.reduce((s, p) => s + p.rating, 0) / properties.length
        : 0,
      pendingPayout: pendingPayoutRow?.pendingPayout ?? 0,
      commissionOwed: Math.round(revenue * COMMISSION_RATE * 100) / 100,
      netPayout: Math.round(revenue * (1 - COMMISSION_RATE) * 100) / 100,
    },
    recentBookings,
    payoutHistory,
  });
});

router.patch("/admin/owners/:id/review", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  const { status, adminNotes, verify } = req.body as {
    status?: string;
    adminNotes?: string;
    verify?: boolean;
  };

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (typeof adminNotes === "string") updates.adminNotes = adminNotes;
  if (verify) updates.status = "active";
  if (status && ["active", "inactive"].includes(status)) updates.status = status;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(updates)
    .where(and(eq(usersTable.id, id), eq(usersTable.role, "owner")))
    .returning({
      id: usersTable.id,
      name: usersTable.name,
      status: usersTable.status,
      adminNotes: usersTable.adminNotes,
    });

  if (!user) {
    res.status(404).json({ error: "Owner not found" });
    return;
  }
  res.json(user);
});

// ── Customer management (pro) ────────────────────────────────────────────────

router.get("/admin/customers/overview", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const customers = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      phone: usersTable.phone,
      status: usersTable.status,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "customer"))
    .orderBy(desc(usersTable.createdAt));

  const bookingAgg = await db
    .select({
      userId: bookingsTable.userId,
      totalBookings: sql<number>`count(*)::int`,
      completedStays: sql<number>`count(*) filter (where ${bookingsTable.status} = 'completed')::int`,
      cancelledBookings: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
      totalSpend: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .groupBy(bookingsTable.userId);

  const reviewAgg = await db
    .select({
      userId: reviewsTable.userId,
      reviewCount: sql<number>`count(*)::int`,
    })
    .from(reviewsTable)
    .groupBy(reviewsTable.userId);

  const refundAgg = await db
    .select({
      userId: bookingsTable.userId,
      refundCount: sql<number>`count(*)::int`,
    })
    .from(paymentsTable)
    .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .where(eq(paymentsTable.status, "refunded"))
    .groupBy(bookingsTable.userId);

  const loyaltyProfiles = await db
    .select({
      userId: userLoyaltyProfilesTable.userId,
      availableCredit: userLoyaltyProfilesTable.availableCreditAmount,
      tierName: loyaltyTiersTable.nameEn,
      tierSlug: loyaltyTiersTable.slug,
    })
    .from(userLoyaltyProfilesTable)
    .leftJoin(loyaltyTiersTable, eq(userLoyaltyProfilesTable.currentTierId, loyaltyTiersTable.id));

  const bookingMap = new Map(bookingAgg.map((r) => [r.userId, r]));
  const reviewMap = new Map(reviewAgg.map((r) => [r.userId, r]));
  const refundMap = new Map(refundAgg.map((r) => [r.userId, r]));
  const loyaltyMap = new Map(loyaltyProfiles.map((r) => [r.userId, r]));

  res.json(customers.map((c) => {
    const b = bookingMap.get(c.id);
    const totalBookings = b?.totalBookings ?? 0;
    const totalSpend = b?.totalSpend ?? 0;
    return {
      ...c,
      totalBookings,
      completedStays: b?.completedStays ?? 0,
      cancelledBookings: b?.cancelledBookings ?? 0,
      totalSpend,
      averageBookingValue: totalBookings > 0 ? Math.round((totalSpend / totalBookings) * 100) / 100 : 0,
      reviewCount: reviewMap.get(c.id)?.reviewCount ?? 0,
      refundCount: refundMap.get(c.id)?.refundCount ?? 0,
      loyaltyTier: loyaltyMap.get(c.id)?.tierName ?? null,
      availableCredit: loyaltyMap.get(c.id)?.availableCredit ?? 0,
    };
  }));
});

router.get("/admin/customers/:id/detail", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  const [customer] = await db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.id, id), eq(usersTable.role, "customer")));

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const [bookingStats] = await db
    .select({
      totalBookings: sql<number>`count(*)::int`,
      completedStays: sql<number>`count(*) filter (where ${bookingsTable.status} = 'completed')::int`,
      cancelledBookings: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
      totalSpend: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .where(eq(bookingsTable.userId, id));

  const recentBookings = await db
    .select({
      id: bookingsTable.id,
      guestName: bookingsTable.guestName,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      totalPrice: bookingsTable.totalPrice,
      status: bookingsTable.status,
      propertyName: propertiesTable.name,
      city: propertiesTable.city,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(bookingsTable.userId, id))
    .orderBy(desc(bookingsTable.createdAt))
    .limit(10);

  const cityRows = await db
    .select({ city: propertiesTable.city, count: sql<number>`count(*)::int` })
    .from(bookingsTable)
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(bookingsTable.userId, id))
    .groupBy(propertiesTable.city)
    .orderBy(sql`count(*) desc`)
    .limit(5);

  const reviews = await db
    .select({
      id: reviewsTable.id,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      createdAt: reviewsTable.createdAt,
      propertyName: propertiesTable.name,
    })
    .from(reviewsTable)
    .leftJoin(propertiesTable, eq(reviewsTable.propertyId, propertiesTable.id))
    .where(eq(reviewsTable.userId, id))
    .orderBy(desc(reviewsTable.createdAt))
    .limit(5);

  const refunds = await db
    .select({
      id: paymentsTable.id,
      amount: paymentsTable.amount,
      status: paymentsTable.status,
      createdAt: paymentsTable.createdAt,
      bookingId: paymentsTable.bookingId,
    })
    .from(paymentsTable)
    .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .where(and(eq(bookingsTable.userId, id), eq(paymentsTable.status, "refunded")))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(8);

  const [loyalty] = await db
    .select({
      availableCredit: userLoyaltyProfilesTable.availableCreditAmount,
      pendingCredit: userLoyaltyProfilesTable.pendingCreditAmount,
      lifetimeSpend: userLoyaltyProfilesTable.lifetimeSpend,
      completedBookingsCount: userLoyaltyProfilesTable.completedBookingsCount,
      tierName: loyaltyTiersTable.nameEn,
      tierSlug: loyaltyTiersTable.slug,
    })
    .from(userLoyaltyProfilesTable)
    .leftJoin(loyaltyTiersTable, eq(userLoyaltyProfilesTable.currentTierId, loyaltyTiersTable.id))
    .where(eq(userLoyaltyProfilesTable.userId, id));

  const auditLog = await db
    .select({
      id: loyaltyAuditLogsTable.id,
      action: loyaltyAuditLogsTable.action,
      reason: loyaltyAuditLogsTable.reason,
      createdAt: loyaltyAuditLogsTable.createdAt,
    })
    .from(loyaltyAuditLogsTable)
    .where(eq(loyaltyAuditLogsTable.targetUserId, id))
    .orderBy(desc(loyaltyAuditLogsTable.createdAt))
    .limit(10);

  const totalBookings = bookingStats?.totalBookings ?? 0;
  const totalSpend = bookingStats?.totalSpend ?? 0;

  res.json({
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      status: customer.status,
      adminNotes: customer.adminNotes,
      createdAt: customer.createdAt,
    },
    stats: {
      totalBookings,
      completedStays: bookingStats?.completedStays ?? 0,
      cancelledBookings: bookingStats?.cancelledBookings ?? 0,
      totalSpend,
      averageBookingValue: totalBookings > 0 ? Math.round((totalSpend / totalBookings) * 100) / 100 : 0,
      reviewCount: reviews.length,
      refundCount: refunds.length,
    },
    loyalty: loyalty ?? null,
    preferredLocations: cityRows.map((r) => r.city),
    recentBookings,
    reviews,
    refunds,
    auditLog,
  });
});

router.patch("/admin/customers/:id/review", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  const { status, adminNotes, loyaltyAdjustment, loyaltyReason } = req.body as {
    status?: string;
    adminNotes?: string;
    loyaltyAdjustment?: number;
    loyaltyReason?: string;
  };

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(and(eq(usersTable.id, id), eq(usersTable.role, "customer")));

  if (!existing) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  if (typeof loyaltyAdjustment === "number" && loyaltyAdjustment !== 0) {
    const reason = typeof loyaltyReason === "string" && loyaltyReason.trim().length >= 3
      ? loyaltyReason.trim()
      : "Admin loyalty adjustment";
    try {
      await manualAdjustReward({
        adminUserId: req.session.userId!,
        targetUserId: id,
        amount: loyaltyAdjustment,
        reason,
        internalNote: typeof adminNotes === "string" ? adminNotes : undefined,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Loyalty adjustment failed";
      res.status(400).json({ error: message });
      return;
    }
  }

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (typeof adminNotes === "string") updates.adminNotes = adminNotes;
  if (status && ["active", "inactive"].includes(status)) updates.status = status;

  if (Object.keys(updates).length === 0 && typeof loyaltyAdjustment !== "number") {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  let user = existing;
  if (Object.keys(updates).length > 0) {
    const [updated] = await db
      .update(usersTable)
      .set(updates)
      .where(eq(usersTable.id, id))
      .returning({
        id: usersTable.id,
        name: usersTable.name,
        status: usersTable.status,
        adminNotes: usersTable.adminNotes,
      });
    user = updated ?? existing;
  }

  res.json(user);
});

// ── Property management (pro) ────────────────────────────────────────────────

router.get("/admin/properties/overview", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const properties = await db.select().from(propertiesTable).orderBy(sql`${propertiesTable.createdAt} DESC`);

  const bookingStats = await db
    .select({
      propertyId: bookingsTable.propertyId,
      bookingCount: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      cancelledCount: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
      lastBookingAt: sql<string>`max(${bookingsTable.createdAt})`,
    })
    .from(bookingsTable)
    .groupBy(bookingsTable.propertyId);

  const policyCounts = await db
    .select({
      propertyId: propertyPoliciesTable.propertyId,
      count: sql<number>`count(*)::int`,
    })
    .from(propertyPoliciesTable)
    .where(eq(propertyPoliciesTable.isEnabled, true))
    .groupBy(propertyPoliciesTable.propertyId);

  const owners = await db
    .select({ id: usersTable.id, status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.role, "owner"));

  const ownerVerified = new Set(owners.filter((o) => o.status === "active").map((o) => o.id));
  const statsMap = new Map(bookingStats.map((s) => [s.propertyId, s]));
  const policyMap = new Map(policyCounts.map((p) => [p.propertyId, p.count]));

  const items = properties.map((p) => {
    const stats = statsMap.get(p.id);
    const bookingCount = stats?.bookingCount ?? 0;
    const cancelledCount = stats?.cancelledCount ?? 0;
    const occupancyRate = Math.min(95, Math.round((bookingCount / Math.max(30, 1)) * 100 / 3));
    return {
      ...p,
      performance: {
        bookingCount,
        revenue: stats?.revenue ?? 0,
        cancelledCount,
        lastBookingAt: stats?.lastBookingAt ?? null,
        occupancyRate,
        policyCount: policyMap.get(p.id) ?? 0,
        ownerVerified: p.ownerId ? ownerVerified.has(p.ownerId) : false,
      },
    };
  });

  res.json(items);
});

router.get("/admin/properties/:id/detail", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid property ID" });
    return;
  }

  const [property] = await db.select().from(propertiesTable).where(eq(propertiesTable.id, id));
  if (!property) {
    res.status(404).json({ error: "Property not found" });
    return;
  }

  let owner: { id: number; name: string; email: string | null; phone: string | null; status: string } | null = null;
  if (property.ownerId) {
    const [row] = await db
      .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, phone: usersTable.phone, status: usersTable.status })
      .from(usersTable)
      .where(eq(usersTable.id, property.ownerId));
    owner = row ?? null;
  }

  const [bookingStats] = await db
    .select({
      bookingCount: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      cancelledCount: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
      lastBookingAt: sql<string>`max(${bookingsTable.createdAt})`,
    })
    .from(bookingsTable)
    .where(eq(bookingsTable.propertyId, id));

  const [policyStats] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(propertyPoliciesTable)
    .where(and(eq(propertyPoliciesTable.propertyId, id), eq(propertyPoliciesTable.isEnabled, true)));

  const recentBookings = await db
    .select({
      id: bookingsTable.id,
      guestName: bookingsTable.guestName,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      totalPrice: bookingsTable.totalPrice,
      status: bookingsTable.status,
      createdAt: bookingsTable.createdAt,
    })
    .from(bookingsTable)
    .where(eq(bookingsTable.propertyId, id))
    .orderBy(desc(bookingsTable.createdAt))
    .limit(8);

  const reviews = await db
    .select({
      id: reviewsTable.id,
      guestName: reviewsTable.guestName,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      createdAt: reviewsTable.createdAt,
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.propertyId, id))
    .orderBy(desc(reviewsTable.createdAt))
    .limit(8);

  const bookingCount = bookingStats?.bookingCount ?? 0;

  res.json({
    property,
    owner,
    performance: {
      bookingCount,
      revenue: bookingStats?.revenue ?? 0,
      cancelledCount: bookingStats?.cancelledCount ?? 0,
      lastBookingAt: bookingStats?.lastBookingAt ?? null,
      occupancyRate: Math.min(95, Math.round((bookingCount / Math.max(30, 1)) * 100 / 3)),
      policyCount: policyStats?.count ?? 0,
      ownerVerified: owner?.status === "active",
    },
    recentBookings,
    reviews,
  });
});

router.patch("/admin/properties/:id/review", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  const { status, featured, adminNotes, approvalChecklist, requestChanges } = req.body as {
    status?: string;
    featured?: boolean;
    adminNotes?: string;
    approvalChecklist?: Record<string, boolean>;
    requestChanges?: boolean;
  };

  const updates: Partial<typeof propertiesTable.$inferInsert> = {};
  if (typeof featured === "boolean") updates.featured = featured;
  if (typeof adminNotes === "string") updates.adminNotes = adminNotes;
  if (approvalChecklist && typeof approvalChecklist === "object") {
    updates.approvalChecklist = approvalChecklist;
  }
  if (requestChanges) {
    updates.status = "pending";
    if (typeof adminNotes === "string" && adminNotes.trim()) {
      updates.adminNotes = adminNotes;
    }
  } else if (status) {
    if (!["pending", "approved", "inactive"].includes(status)) {
      res.status(400).json({ error: "Invalid status" });
      return;
    }
    updates.status = status;
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  const [prop] = await db.update(propertiesTable).set(updates).where(eq(propertiesTable.id, id)).returning();
  if (!prop) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  res.json(prop);
});

router.patch("/admin/properties/:id/status", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!["pending", "approved", "inactive"].includes(status)) {
    res.status(400).json({ error: "status must be pending, approved, or inactive" });
    return;
  }
  const [prop] = await db.update(propertiesTable).set({ status }).where(eq(propertiesTable.id, id)).returning({ id: propertiesTable.id, status: propertiesTable.status });
  if (!prop) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  res.json(prop);
});

// ── Revenue report ───────────────────────────────────────────────────────────

router.get("/admin/bookings/:id/detail", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid booking ID" });
    return;
  }

  const [booking] = await db
    .select({
      id: bookingsTable.id,
      propertyId: bookingsTable.propertyId,
      userId: bookingsTable.userId,
      guestName: bookingsTable.guestName,
      guestEmail: bookingsTable.guestEmail,
      guestPhone: bookingsTable.guestPhone,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      guests: bookingsTable.guests,
      nightPrice: bookingsTable.nightPrice,
      numberOfNights: bookingsTable.numberOfNights,
      serviceFee: bookingsTable.serviceFee,
      cleaningFee: bookingsTable.cleaningFee,
      taxAmount: bookingsTable.taxAmount,
      totalPrice: bookingsTable.totalPrice,
      status: bookingsTable.status,
      paymentStatus: bookingsTable.paymentStatus,
      notes: bookingsTable.notes,
      createdAt: bookingsTable.createdAt,
      property: {
        id: propertiesTable.id,
        name: propertiesTable.name,
        city: propertiesTable.city,
        address: propertiesTable.address,
        hostName: propertiesTable.hostName,
        ownerId: propertiesTable.ownerId,
      },
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(bookingsTable.id, id));

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const ownerId = booking.property?.ownerId;
  let owner: { id: number; name: string; email: string | null; phone: string | null } | null = null;
  if (ownerId) {
    const [row] = await db
      .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, phone: usersTable.phone })
      .from(usersTable)
      .where(eq(usersTable.id, ownerId));
    owner = row ?? null;
  }

  const payments = await db
    .select({
      id: paymentsTable.id,
      amount: paymentsTable.amount,
      currency: paymentsTable.currency,
      method: paymentsTable.method,
      status: paymentsTable.status,
      transactionRef: paymentsTable.transactionRef,
      paidAt: paymentsTable.paidAt,
      createdAt: paymentsTable.createdAt,
    })
    .from(paymentsTable)
    .where(eq(paymentsTable.bookingId, id))
    .orderBy(sql`${paymentsTable.createdAt} DESC`);

  const gross = booking.totalPrice ?? 0;
  const commission = booking.serviceFee && booking.serviceFee > 0
    ? booking.serviceFee
    : Math.round(gross * COMMISSION_RATE * 1000) / 1000;

  res.json({
    booking,
    owner,
    payments,
    financials: {
      gross,
      commission,
      ownerPayout: Math.max(0, Math.round((gross - commission) * 1000) / 1000),
    },
  });
});

router.get("/admin/revenue", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const byProperty = await db
    .select({
      propertyId: bookingsTable.propertyId,
      propertyName: propertiesTable.name,
      total: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} != 'cancelled'), 0)::float`,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(bookingsTable.propertyId, propertiesTable.name)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} != 'cancelled'), 0) DESC`)
    .limit(10);

  const payments = await db.select({
    status: paymentsTable.status,
    total: sql<number>`count(*)::int`,
    amount: sql<number>`coalesce(sum(${paymentsTable.amount}), 0)::float`,
  }).from(paymentsTable).groupBy(paymentsTable.status);

  res.json({ byProperty, payments });
});

// ── Finance control center ───────────────────────────────────────────────────

router.get("/admin/finance/overview", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  await syncOwnerPayouts();

  const [bookingFin] = await db.select({
    grossBookingValue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    cancelledRevenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} in ('cancelled', 'expired')), 0)::float`,
    commission: sql<number>`coalesce(sum(${bookingsTable.serviceFee}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    paidBookings: sql<number>`count(*) filter (where ${bookingsTable.paymentStatus} = 'paid')::int`,
  }).from(bookingsTable);

  const gross = bookingFin?.grossBookingValue ?? 0;
  const commission = (bookingFin?.commission ?? 0) > 0
    ? bookingFin!.commission
    : Math.round(gross * COMMISSION_RATE * 1000) / 1000;
  const ownerPayoutAmount = Math.max(0, Math.round((gross - commission) * 1000) / 1000);

  const [paymentFin] = await db.select({
    pendingPayments: sql<number>`count(*) filter (where ${paymentsTable.status} = 'pending')::int`,
    failedPayments: sql<number>`count(*) filter (where ${paymentsTable.status} = 'failed')::int`,
    refunds: sql<number>`coalesce(sum(${paymentsTable.amount}) filter (where ${paymentsTable.status} = 'refunded'), 0)::float`,
    refundCount: sql<number>`count(*) filter (where ${paymentsTable.status} = 'refunded')::int`,
  }).from(paymentsTable);

  const [payoutFin] = await db.select({
    pendingPayouts: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} in ('pending', 'approved'))::int`,
    pendingPayoutAmount: sql<number>`coalesce(sum(${ownerPayoutsTable.netAmount}) filter (where ${ownerPayoutsTable.status} in ('pending', 'approved')), 0)::float`,
    completedPayouts: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} = 'paid')::int`,
    completedPayoutAmount: sql<number>`coalesce(sum(${ownerPayoutsTable.netAmount}) filter (where ${ownerPayoutsTable.status} = 'paid'), 0)::float`,
    onHold: sql<number>`count(*) filter (where ${ownerPayoutsTable.status} = 'on_hold')::int`,
  }).from(ownerPayoutsTable);

  const monthlyTrend = await db.select({
    month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
    revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    commission: sql<number>`coalesce(sum(${bookingsTable.serviceFee}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    bookings: sql<number>`count(*)::int`,
  })
    .from(bookingsTable)
    .where(sql`${bookingsTable.createdAt} >= now() - interval '12 months'`)
    .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt})`);

  const paymentMethods = await db.select({
    method: paymentsTable.method,
    count: sql<number>`count(*)::int`,
    amount: sql<number>`coalesce(sum(${paymentsTable.amount}), 0)::float`,
  }).from(paymentsTable).groupBy(paymentsTable.method);

  res.json({
    kpis: {
      grossBookingValue: gross,
      platformCommission: commission,
      ownerPayoutAmount,
      netPlatformRevenue: commission,
      refunds: paymentFin?.refunds ?? 0,
      refundCount: paymentFin?.refundCount ?? 0,
      cancelledRevenue: bookingFin?.cancelledRevenue ?? 0,
      pendingPayments: paymentFin?.pendingPayments ?? 0,
      failedPayments: paymentFin?.failedPayments ?? 0,
      paidBookings: bookingFin?.paidBookings ?? 0,
      pendingPayouts: payoutFin?.pendingPayouts ?? 0,
      pendingPayoutAmount: payoutFin?.pendingPayoutAmount ?? 0,
      completedPayouts: payoutFin?.completedPayouts ?? 0,
      completedPayoutAmount: payoutFin?.completedPayoutAmount ?? 0,
      onHoldPayouts: payoutFin?.onHold ?? 0,
    },
    monthlyTrend: monthlyTrend.map((m) => ({
      ...m,
      commission: m.commission > 0 ? m.commission : Math.round(m.revenue * COMMISSION_RATE * 100) / 100,
    })),
    paymentMethods,
  });
});

router.get("/admin/finance/payouts", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  await syncOwnerPayouts();

  const statusFilter = typeof req.query.status === "string" ? req.query.status : "all";
  const conditions = statusFilter !== "all" ? [eq(ownerPayoutsTable.status, statusFilter)] : [];

  const payouts = await db
    .select({
      id: ownerPayoutsTable.id,
      bookingId: ownerPayoutsTable.bookingId,
      grossAmount: ownerPayoutsTable.grossAmount,
      commissionAmount: ownerPayoutsTable.commissionAmount,
      netAmount: ownerPayoutsTable.netAmount,
      status: ownerPayoutsTable.status,
      bankStatus: ownerPayoutsTable.bankStatus,
      paymentRef: ownerPayoutsTable.paymentRef,
      adminNotes: ownerPayoutsTable.adminNotes,
      payoutDate: ownerPayoutsTable.payoutDate,
      createdAt: ownerPayoutsTable.createdAt,
      ownerName: usersTable.name,
      ownerEmail: usersTable.email,
      propertyName: propertiesTable.name,
      guestName: bookingsTable.guestName,
      checkIn: bookingsTable.checkIn,
    })
    .from(ownerPayoutsTable)
    .innerJoin(usersTable, eq(ownerPayoutsTable.ownerId, usersTable.id))
    .innerJoin(propertiesTable, eq(ownerPayoutsTable.propertyId, propertiesTable.id))
    .innerJoin(bookingsTable, eq(ownerPayoutsTable.bookingId, bookingsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ownerPayoutsTable.createdAt))
    .limit(200);

  res.json(payouts);
});

router.patch("/admin/finance/payouts/:id", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const id = Number(req.params.id);
  const { status, adminNotes, paymentRef, markPaid } = req.body as {
    status?: string;
    adminNotes?: string;
    paymentRef?: string;
    markPaid?: boolean;
  };

  const updates: Partial<typeof ownerPayoutsTable.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (typeof adminNotes === "string") updates.adminNotes = adminNotes;
  if (typeof paymentRef === "string") updates.paymentRef = paymentRef;

  if (markPaid) {
    updates.status = "paid";
    updates.payoutDate = new Date();
  } else if (status) {
    const allowed = ["pending", "approved", "on_hold", "paid", "failed"];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: "Invalid payout status" });
      return;
    }
    updates.status = status;
    if (status === "paid") updates.payoutDate = new Date();
  }

  if (Object.keys(updates).length <= 1) {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  const [row] = await db
    .update(ownerPayoutsTable)
    .set(updates)
    .where(eq(ownerPayoutsTable.id, id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Payout not found" });
    return;
  }
  await logAdminAudit(req, {
    action: "payout_update",
    entityType: "owner_payout",
    entityId: id,
    summary: `Payout #${id} → ${row.status}`,
    newValue: updates as Record<string, unknown>,
  });
  res.json(row);
});

router.get("/admin/finance/payments", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const limit = Math.min(Number(req.query.limit ?? 100), 250);
  const logs = await db
    .select({
      id: paymentsTable.id,
      amount: paymentsTable.amount,
      currency: paymentsTable.currency,
      method: paymentsTable.method,
      status: paymentsTable.status,
      transactionRef: paymentsTable.transactionRef,
      paidAt: paymentsTable.paidAt,
      createdAt: paymentsTable.createdAt,
      bookingId: paymentsTable.bookingId,
      guestName: bookingsTable.guestName,
      propertyName: propertiesTable.name,
    })
    .from(paymentsTable)
    .leftJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(limit);

  res.json(logs);
});

router.get("/admin/finance/reports", async (req, res): Promise<void> => {
  if (!requireSuperAdmin(req, res)) return;

  const byProperty = await db
    .select({
      propertyId: bookingsTable.propertyId,
      propertyName: propertiesTable.name,
      city: propertiesTable.city,
      total: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      commission: sql<number>`coalesce(sum(${bookingsTable.serviceFee}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(bookingsTable.propertyId, propertiesTable.name, propertiesTable.city)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0) DESC`)
    .limit(20);

  const byOwner = await db
    .select({
      ownerId: propertiesTable.ownerId,
      ownerName: usersTable.name,
      properties: sql<number>`count(distinct ${propertiesTable.id})::int`,
      bookings: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      commission: sql<number>`coalesce(sum(${bookingsTable.serviceFee}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .leftJoin(usersTable, eq(propertiesTable.ownerId, usersTable.id))
    .groupBy(propertiesTable.ownerId, usersTable.name)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0) DESC`)
    .limit(20);

  const byLocation = await db
    .select({
      city: propertiesTable.city,
      bookings: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(propertiesTable.city)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0) DESC`)
    .limit(15);

  const byMonth = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${bookingsTable.createdAt}), 'YYYY-MM')`,
      bookings: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
    })
    .from(bookingsTable)
    .groupBy(sql`date_trunc('month', ${bookingsTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${bookingsTable.createdAt}) DESC`)
    .limit(12);

  const refunds = await db
    .select({
      id: paymentsTable.id,
      bookingId: paymentsTable.bookingId,
      amount: paymentsTable.amount,
      createdAt: paymentsTable.createdAt,
      guestName: bookingsTable.guestName,
      propertyName: propertiesTable.name,
    })
    .from(paymentsTable)
    .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(paymentsTable.status, "refunded"))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(30);

  const cancelled = await db
    .select({
      id: bookingsTable.id,
      guestName: bookingsTable.guestName,
      totalPrice: bookingsTable.totalPrice,
      status: bookingsTable.status,
      createdAt: bookingsTable.createdAt,
      propertyName: propertiesTable.name,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(inArray(bookingsTable.status, ["cancelled", "expired"]))
    .orderBy(desc(bookingsTable.createdAt))
    .limit(30);

  res.json({
    byProperty: byProperty.map((r) => ({
      ...r,
      commission: r.commission > 0 ? r.commission : Math.round(r.revenue * COMMISSION_RATE * 100) / 100,
    })),
    byOwner: byOwner.map((r) => ({
      ...r,
      commission: r.commission > 0 ? r.commission : Math.round(r.revenue * COMMISSION_RATE * 100) / 100,
    })),
    byLocation,
    byMonth,
    refunds,
    cancelled,
  });
});

export default router;
