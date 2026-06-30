import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { db, propertiesTable, bookingsTable, usersTable } from "@workspace/db";
import { requireRole } from "../middleware/auth";

const router: IRouter = Router();

router.get("/admin/map/intelligence", requireRole("super_admin"), async (_req, res): Promise<void> => {
  const bookingStats = await db
    .select({
      propertyId: bookingsTable.propertyId,
      bookingCount: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      cancelledCount: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
    })
    .from(bookingsTable)
    .groupBy(bookingsTable.propertyId);

  const statsMap = new Map(bookingStats.map((s) => [s.propertyId, s]));

  const properties = await db
    .select({
      id: propertiesTable.id,
      name: propertiesTable.name,
      city: propertiesTable.city,
      status: propertiesTable.status,
      pricePerNight: propertiesTable.pricePerNight,
      rating: propertiesTable.rating,
      latitude: propertiesTable.latitude,
      longitude: propertiesTable.longitude,
      ownerId: propertiesTable.ownerId,
      hostName: propertiesTable.hostName,
      featured: propertiesTable.featured,
    })
    .from(propertiesTable)
    .orderBy(desc(propertiesTable.createdAt));

  const owners = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.role, "owner"));
  const ownerMap = new Map(owners.map((o) => [o.id, o.name]));

  const markers = properties.map((p) => {
    const stats = statsMap.get(p.id);
    const bookingCount = stats?.bookingCount ?? 0;
    const revenue = stats?.revenue ?? 0;
    const cancelledCount = stats?.cancelledCount ?? 0;
    const cancelRate = bookingCount > 0 ? cancelledCount / bookingCount : 0;
    const occupancyRate = Math.min(95, Math.round((bookingCount / Math.max(30, 1)) * 100 / 3));
    const performance: "high" | "mid" | "low" =
      revenue >= 500 || bookingCount >= 5 ? "high"
        : revenue >= 100 || bookingCount >= 2 ? "mid"
          : "low";

    return {
      ...p,
      ownerName: p.ownerId ? ownerMap.get(p.ownerId) ?? p.hostName : p.hostName,
      bookingCount,
      revenue,
      occupancyRate,
      cancelRate: Math.round(cancelRate * 100),
      performance,
      hasCoords: !!(p.latitude && p.longitude),
    };
  });

  const byCity = await db
    .select({
      city: propertiesTable.city,
      propertyCount: sql<number>`count(distinct ${propertiesTable.id})::int`,
      bookings: sql<number>`count(${bookingsTable.id})::int`,
      revenue: sql<number>`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0)::float`,
      cancelled: sql<number>`count(*) filter (where ${bookingsTable.status} in ('cancelled', 'expired'))::int`,
    })
    .from(propertiesTable)
    .leftJoin(bookingsTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .groupBy(propertiesTable.city)
    .orderBy(sql`coalesce(sum(${bookingsTable.totalPrice}) filter (where ${bookingsTable.status} not in ('cancelled', 'expired')), 0) DESC`);

  const locationInsights = byCity.map((row) => {
    const demandScore = row.bookings;
    const supplyScore = row.propertyCount;
    const cancelRate = row.bookings > 0 ? row.cancelled / row.bookings : 0;
    return {
      city: row.city,
      propertyCount: row.propertyCount,
      bookings: row.bookings,
      revenue: row.revenue,
      cancelRate: Math.round(cancelRate * 100),
      demandLevel: demandScore >= 10 ? "high" : demandScore >= 3 ? "medium" : "low",
      supplyLevel: supplyScore >= 5 ? "high" : supplyScore >= 2 ? "medium" : "low",
      insight:
        supplyScore < 2 && demandScore >= 3 ? "low_supply_high_demand"
          : cancelRate > 0.25 ? "high_cancellation"
            : demandScore >= 10 ? "high_demand"
              : "balanced",
    };
  });

  const kpis = {
    totalProperties: properties.length,
    withCoordinates: markers.filter((m) => m.hasCoords).length,
    approved: markers.filter((m) => m.status === "approved").length,
    pending: markers.filter((m) => m.status === "pending").length,
    inactive: markers.filter((m) => m.status === "inactive").length,
    highPerforming: markers.filter((m) => m.performance === "high").length,
    lowPerforming: markers.filter((m) => m.performance === "low").length,
    cities: byCity.length,
  };

  res.json({ kpis, markers, locationInsights });
});

export default router;
