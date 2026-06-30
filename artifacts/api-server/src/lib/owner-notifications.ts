import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  bookingsTable,
  db,
  ownerMessageThreadsTable,
  ownerNotificationsTable,
  ownerPayoutsTable,
  propertiesTable,
  reviewsTable,
} from "@workspace/db";

type NotifSeed = {
  notificationType: string;
  titleKey: string;
  bodyKey?: string;
  href?: string;
  entityType?: string;
  entityId: number;
};

async function getOwnerPropertyIds(ownerId: number): Promise<number[]> {
  const props = await db.select({ id: propertiesTable.id }).from(propertiesTable).where(eq(propertiesTable.ownerId, ownerId));
  return props.map((p) => p.id);
}

export async function syncOwnerNotifications(ownerId: number): Promise<void> {
  const propIds = await getOwnerPropertyIds(ownerId);
  const seeds: NotifSeed[] = [];
  const today = new Date().toISOString().slice(0, 10);
  const inTwoDays = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  if (propIds.length > 0) {
    const pendingBookings = await db
      .select({ id: bookingsTable.id })
      .from(bookingsTable)
      .where(and(inArray(bookingsTable.propertyId, propIds), sql`${bookingsTable.status} in ('pending', 'held', 'pending_payment')`));
    for (const b of pendingBookings) {
      seeds.push({
        notificationType: "pending_booking",
        titleKey: "owner_notif_pending_booking",
        bodyKey: "owner_notif_pending_booking_body",
        href: `/owner/bookings/${b.id}`,
        entityType: "booking",
        entityId: b.id,
      });
    }

    const paymentIssues = await db
      .select({ id: bookingsTable.id })
      .from(bookingsTable)
      .where(and(
        inArray(bookingsTable.propertyId, propIds),
        sql`${bookingsTable.paymentStatus} in ('failed', 'pending')`,
        sql`${bookingsTable.status} not in ('cancelled', 'expired')`,
      ));
    for (const b of paymentIssues) {
      seeds.push({
        notificationType: "payment_failed",
        titleKey: "owner_notif_payment_issue",
        bodyKey: "owner_notif_payment_issue_body",
        href: `/owner/bookings/${b.id}`,
        entityType: "booking",
        entityId: b.id,
      });
    }

    const checkIns = await db
      .select({ id: bookingsTable.id })
      .from(bookingsTable)
      .where(and(
        inArray(bookingsTable.propertyId, propIds),
        eq(bookingsTable.status, "confirmed"),
        sql`${bookingsTable.checkIn} >= ${today}`,
        sql`${bookingsTable.checkIn} <= ${inTwoDays}`,
      ));
    for (const b of checkIns) {
      seeds.push({
        notificationType: "upcoming_checkin",
        titleKey: "owner_notif_checkin",
        bodyKey: "owner_notif_checkin_body",
        href: `/owner/bookings/${b.id}`,
        entityType: "booking",
        entityId: b.id,
      });
    }

    const checkOuts = await db
      .select({ id: bookingsTable.id })
      .from(bookingsTable)
      .where(and(
        inArray(bookingsTable.propertyId, propIds),
        sql`${bookingsTable.status} in ('confirmed', 'completed')`,
        sql`${bookingsTable.checkOut} >= ${today}`,
        sql`${bookingsTable.checkOut} <= ${inTwoDays}`,
      ));
    for (const b of checkOuts) {
      seeds.push({
        notificationType: "upcoming_checkout",
        titleKey: "owner_notif_checkout",
        bodyKey: "owner_notif_checkout_body",
        href: `/owner/bookings/${b.id}`,
        entityType: "booking",
        entityId: b.id,
      });
    }

    const reviewsNeedingReply = await db
      .select({ id: reviewsTable.id })
      .from(reviewsTable)
      .where(and(
        inArray(reviewsTable.propertyId, propIds),
        eq(reviewsTable.status, "approved"),
        sql`${reviewsTable.ownerReply} is null`,
      ))
      .limit(20);
    for (const r of reviewsNeedingReply) {
      seeds.push({
        notificationType: "review_received",
        titleKey: "owner_notif_review",
        bodyKey: "owner_notif_review_body",
        href: "/owner/reviews",
        entityType: "review",
        entityId: r.id,
      });
    }
  }

  const unreadThreads = await db
    .select({ id: ownerMessageThreadsTable.id })
    .from(ownerMessageThreadsTable)
    .where(and(eq(ownerMessageThreadsTable.ownerId, ownerId), sql`${ownerMessageThreadsTable.unreadOwner} > 0`));
  for (const th of unreadThreads) {
    seeds.push({
      notificationType: "guest_message",
      titleKey: "owner_notif_message",
      bodyKey: "owner_notif_message_body",
      href: `/owner/messages`,
      entityType: "thread",
      entityId: th.id,
    });
  }

  const pendingPayouts = await db
    .select({ id: ownerPayoutsTable.id })
    .from(ownerPayoutsTable)
    .where(and(eq(ownerPayoutsTable.ownerId, ownerId), eq(ownerPayoutsTable.status, "pending")));
  for (const p of pendingPayouts) {
    seeds.push({
      notificationType: "payout_pending",
      titleKey: "owner_notif_payout",
      bodyKey: "owner_notif_payout_body",
      href: "/owner/earnings",
      entityType: "payout",
      entityId: p.id,
    });
  }

  const pendingProps = await db
    .select({ id: propertiesTable.id })
    .from(propertiesTable)
    .where(and(eq(propertiesTable.ownerId, ownerId), eq(propertiesTable.status, "pending")));
  for (const p of pendingProps) {
    seeds.push({
      notificationType: "listing_pending",
      titleKey: "owner_notif_listing_pending",
      bodyKey: "owner_notif_listing_pending_body",
      href: "/owner/properties",
      entityType: "property",
      entityId: p.id,
    });
  }

  const activeKeys = new Set(seeds.map((s) => `${s.notificationType}:${s.entityId}`));

  for (const seed of seeds) {
    const [existing] = await db
      .select({ id: ownerNotificationsTable.id })
      .from(ownerNotificationsTable)
      .where(and(
        eq(ownerNotificationsTable.ownerId, ownerId),
        eq(ownerNotificationsTable.notificationType, seed.notificationType),
        eq(ownerNotificationsTable.entityId, seed.entityId),
      ));
    if (!existing) {
      await db.insert(ownerNotificationsTable).values({
        ownerId,
        notificationType: seed.notificationType,
        titleKey: seed.titleKey,
        bodyKey: seed.bodyKey ?? null,
        href: seed.href ?? null,
        entityType: seed.entityType ?? null,
        entityId: seed.entityId,
      });
    }
  }

  const existing = await db
    .select()
    .from(ownerNotificationsTable)
    .where(and(eq(ownerNotificationsTable.ownerId, ownerId), eq(ownerNotificationsTable.read, false)));

  const staleIds = existing
    .filter((n) => n.entityId != null && !activeKeys.has(`${n.notificationType}:${n.entityId}`))
    .map((n) => n.id);

  if (staleIds.length > 0) {
    await db.delete(ownerNotificationsTable).where(inArray(ownerNotificationsTable.id, staleIds));
  }
}

export async function listOwnerNotifications(ownerId: number) {
  await syncOwnerNotifications(ownerId);
  return db
    .select()
    .from(ownerNotificationsTable)
    .where(eq(ownerNotificationsTable.ownerId, ownerId))
    .orderBy(desc(ownerNotificationsTable.createdAt))
    .limit(50);
}
