import { Router, type IRouter } from "express";
import { alias } from "drizzle-orm/pg-core";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db, reviewsTable, propertiesTable, usersTable,
} from "@workspace/db";

const customerUser = alias(usersTable, "review_customer");
const ownerUser = alias(usersTable, "review_owner");
import { requireRole } from "../middleware/auth";
import { logAdminAudit } from "../lib/admin-audit";

const router: IRouter = Router();

router.get("/admin/reviews/overview", requireRole("super_admin"), async (req, res): Promise<void> => {
  const statusFilter = typeof req.query.status === "string" ? req.query.status : "all";
  const conditions = statusFilter !== "all" ? [eq(reviewsTable.status, statusFilter)] : [];

  const [stats] = await db.select({
    total: sql<number>`count(*)::int`,
    pending: sql<number>`count(*) filter (where ${reviewsTable.status} = 'pending')::int`,
    approved: sql<number>`count(*) filter (where ${reviewsTable.status} = 'approved')::int`,
    hidden: sql<number>`count(*) filter (where ${reviewsTable.status} = 'hidden')::int`,
    reported: sql<number>`count(*) filter (where ${reviewsTable.status} = 'reported')::int`,
    rejected: sql<number>`count(*) filter (where ${reviewsTable.status} = 'rejected')::int`,
    lowRating: sql<number>`count(*) filter (where ${reviewsTable.rating} <= 2)::int`,
    avgRating: sql<number>`coalesce(avg(${reviewsTable.rating}), 0)::float`,
  }).from(reviewsTable);

  const propertyAverages = await db
    .select({
      propertyId: reviewsTable.propertyId,
      propertyName: propertiesTable.name,
      avgRating: sql<number>`avg(${reviewsTable.rating})::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviewsTable)
    .leftJoin(propertiesTable, eq(reviewsTable.propertyId, propertiesTable.id))
    .groupBy(reviewsTable.propertyId, propertiesTable.name)
    .orderBy(sql`avg(${reviewsTable.rating}) asc`)
    .limit(5);

  const ownerAverages = await db
    .select({
      ownerId: propertiesTable.ownerId,
      ownerName: ownerUser.name,
      avgRating: sql<number>`avg(${reviewsTable.rating})::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviewsTable)
    .innerJoin(propertiesTable, eq(reviewsTable.propertyId, propertiesTable.id))
    .leftJoin(ownerUser, eq(propertiesTable.ownerId, ownerUser.id))
    .groupBy(propertiesTable.ownerId, ownerUser.name)
    .orderBy(sql`avg(${reviewsTable.rating}) desc`)
    .limit(5);

  const reviews = await db
    .select({
      id: reviewsTable.id,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      guestName: reviewsTable.guestName,
      status: reviewsTable.status,
      reportCount: reviewsTable.reportCount,
      adminReply: reviewsTable.adminReply,
      adminNotes: reviewsTable.adminNotes,
      createdAt: reviewsTable.createdAt,
      bookingId: reviewsTable.bookingId,
      propertyId: reviewsTable.propertyId,
      propertyName: propertiesTable.name,
      city: propertiesTable.city,
      ownerName: ownerUser.name,
      customerName: customerUser.name,
      customerEmail: customerUser.email,
    })
    .from(reviewsTable)
    .leftJoin(propertiesTable, eq(reviewsTable.propertyId, propertiesTable.id))
    .leftJoin(ownerUser, eq(propertiesTable.ownerId, ownerUser.id))
    .leftJoin(customerUser, eq(reviewsTable.userId, customerUser.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(reviewsTable.createdAt))
    .limit(100);

  res.json({
    stats: stats ?? { total: 0, pending: 0, approved: 0, hidden: 0, reported: 0, rejected: 0, lowRating: 0, avgRating: 0 },
    propertyAverages,
    ownerAverages,
    reviews,
  });
});

router.patch("/admin/reviews/:id/moderate", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { status, adminReply, adminNotes, report } = req.body as {
    status?: string;
    adminReply?: string;
    adminNotes?: string;
    report?: boolean;
  };

  const updates: Partial<typeof reviewsTable.$inferInsert> = {};
  if (status && ["pending", "approved", "hidden", "rejected", "reported"].includes(status)) {
    updates.status = status;
  }
  if (typeof adminReply === "string") updates.adminReply = adminReply;
  if (typeof adminNotes === "string") updates.adminNotes = adminNotes;

  if (Object.keys(updates).length === 0 && !report) {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  if (report) {
    const [current] = await db.select({ reportCount: reviewsTable.reportCount, status: reviewsTable.status })
      .from(reviewsTable).where(eq(reviewsTable.id, id));
    if (current) {
      updates.reportCount = (current.reportCount ?? 0) + 1;
      if (!updates.status) updates.status = "reported";
    }
  }

  const [review] = await db.update(reviewsTable).set(updates).where(eq(reviewsTable.id, id)).returning();
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }
  await logAdminAudit(req, {
    action: "review_moderate",
    entityType: "review",
    entityId: id,
    summary: `Review #${id} moderated`,
    newValue: updates as Record<string, unknown>,
  });
  res.json(review);
});

export default router;
