import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db, supportTicketsTable, usersTable, propertiesTable, bookingsTable, paymentsTable,
} from "@workspace/db";
import { currentUserId, requireRole } from "../middleware/auth";
import { logAdminAudit } from "../lib/admin-audit";

const router: IRouter = Router();

const TICKET_TYPES = [
  "customer_complaint", "owner_complaint", "refund_request", "payment_dispute",
  "booking_issue", "property_quality", "damage_report", "no_show", "cancellation_dispute", "technical",
] as const;

async function syncRefundTickets(): Promise<void> {
  const refunds = await db
    .select({
      bookingId: paymentsTable.bookingId,
      amount: paymentsTable.amount,
      guestName: bookingsTable.guestName,
      userId: bookingsTable.userId,
      propertyId: bookingsTable.propertyId,
      ownerId: propertiesTable.ownerId,
    })
    .from(paymentsTable)
    .innerJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(paymentsTable.status, "refunded"))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(50);

  for (const r of refunds) {
    const [existing] = await db
      .select({ id: supportTicketsTable.id })
      .from(supportTicketsTable)
      .where(and(
        eq(supportTicketsTable.bookingId, r.bookingId),
        eq(supportTicketsTable.type, "refund_request"),
      ));
    if (existing) continue;

    const [ticket] = await db.insert(supportTicketsTable).values({
      ticketNumber: "TEMP",
      type: "refund_request",
      priority: "medium",
      status: "open",
      customerId: r.userId,
      ownerId: r.ownerId ?? undefined,
      propertyId: r.propertyId,
      bookingId: r.bookingId,
      subject: `Refund request — booking #${r.bookingId}`,
      description: `Automated ticket from refunded payment (${r.amount} OMR) for ${r.guestName}.`,
    }).returning();

    if (ticket) {
      await db.update(supportTicketsTable)
        .set({ ticketNumber: `SUP-${String(ticket.id).padStart(6, "0")}` })
        .where(eq(supportTicketsTable.id, ticket.id));
    }
  }
}

router.get("/admin/support/overview", requireRole("super_admin"), async (req, res): Promise<void> => {
  await syncRefundTickets();

  const statusFilter = typeof req.query.status === "string" ? req.query.status : "all";
  const typeFilter = typeof req.query.type === "string" ? req.query.type : "all";
  const conditions = [];
  if (statusFilter !== "all") conditions.push(eq(supportTicketsTable.status, statusFilter));
  if (typeFilter !== "all") conditions.push(eq(supportTicketsTable.type, typeFilter));

  const [stats] = await db.select({
    total: sql<number>`count(*)::int`,
    open: sql<number>`count(*) filter (where ${supportTicketsTable.status} = 'open')::int`,
    inProgress: sql<number>`count(*) filter (where ${supportTicketsTable.status} = 'in_progress')::int`,
    escalated: sql<number>`count(*) filter (where ${supportTicketsTable.status} = 'escalated')::int`,
    resolved: sql<number>`count(*) filter (where ${supportTicketsTable.status} in ('resolved', 'closed'))::int`,
    critical: sql<number>`count(*) filter (where ${supportTicketsTable.priority} = 'critical')::int`,
  }).from(supportTicketsTable);

  const tickets = await db
    .select({
      id: supportTicketsTable.id,
      ticketNumber: supportTicketsTable.ticketNumber,
      type: supportTicketsTable.type,
      priority: supportTicketsTable.priority,
      status: supportTicketsTable.status,
      subject: supportTicketsTable.subject,
      description: supportTicketsTable.description,
      internalNotes: supportTicketsTable.internalNotes,
      resolutionNotes: supportTicketsTable.resolutionNotes,
      bookingId: supportTicketsTable.bookingId,
      createdAt: supportTicketsTable.createdAt,
      updatedAt: supportTicketsTable.updatedAt,
      customerName: sql<string>`(select name from users where id = ${supportTicketsTable.customerId})`,
      ownerName: sql<string>`(select name from users where id = ${supportTicketsTable.ownerId})`,
      propertyName: propertiesTable.name,
      assignedAdminName: sql<string>`(select name from users where id = ${supportTicketsTable.assignedAdminId})`,
    })
    .from(supportTicketsTable)
    .leftJoin(propertiesTable, eq(supportTicketsTable.propertyId, propertiesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(supportTicketsTable.updatedAt))
    .limit(100);

  res.json({ stats: stats ?? { total: 0, open: 0, inProgress: 0, escalated: 0, resolved: 0, critical: 0 }, tickets });
});

router.post("/admin/support/tickets", requireRole("super_admin"), async (req, res): Promise<void> => {
  const { type, priority, subject, description, customerId, ownerId, propertyId, bookingId } = req.body as {
    type?: string;
    priority?: string;
    subject?: string;
    description?: string;
    customerId?: number;
    ownerId?: number;
    propertyId?: number;
    bookingId?: number;
  };

  if (!type || !TICKET_TYPES.includes(type as typeof TICKET_TYPES[number])) {
    res.status(400).json({ error: "Invalid ticket type" });
    return;
  }
  if (!subject?.trim() || !description?.trim()) {
    res.status(400).json({ error: "Subject and description are required" });
    return;
  }

  const [ticket] = await db.insert(supportTicketsTable).values({
    ticketNumber: "TEMP",
    type,
    priority: ["low", "medium", "high", "critical"].includes(priority ?? "") ? priority! : "medium",
    status: "open",
    customerId: customerId ?? undefined,
    ownerId: ownerId ?? undefined,
    propertyId: propertyId ?? undefined,
    bookingId: bookingId ?? undefined,
    subject: subject.trim(),
    description: description.trim(),
  }).returning();

  if (!ticket) {
    res.status(500).json({ error: "Failed to create ticket" });
    return;
  }

  const ticketNumber = `SUP-${String(ticket.id).padStart(6, "0")}`;
  const [updated] = await db.update(supportTicketsTable)
    .set({ ticketNumber })
    .where(eq(supportTicketsTable.id, ticket.id))
    .returning();

  res.status(201).json(updated);
});

router.patch("/admin/support/tickets/:id", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { status, priority, internalNotes, resolutionNotes, assignToMe } = req.body as {
    status?: string;
    priority?: string;
    internalNotes?: string;
    resolutionNotes?: string;
    assignToMe?: boolean;
  };

  const updates: Partial<typeof supportTicketsTable.$inferInsert> = {
    updatedAt: new Date(),
  };

  const allowedStatus = ["open", "in_progress", "waiting_customer", "waiting_owner", "escalated", "resolved", "closed"];
  if (status && allowedStatus.includes(status)) updates.status = status;
  if (priority && ["low", "medium", "high", "critical"].includes(priority)) updates.priority = priority;
  if (typeof internalNotes === "string") updates.internalNotes = internalNotes;
  if (typeof resolutionNotes === "string") updates.resolutionNotes = resolutionNotes;
  if (assignToMe) updates.assignedAdminId = currentUserId(req);

  if (Object.keys(updates).length <= 1) {
    res.status(400).json({ error: "No updates provided" });
    return;
  }

  const [ticket] = await db.update(supportTicketsTable).set(updates).where(eq(supportTicketsTable.id, id)).returning();
  if (!ticket) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }
  await logAdminAudit(req, {
    action: "support_update",
    entityType: "support_ticket",
    entityId: id,
    summary: `Ticket ${ticket.ticketNumber} updated`,
    newValue: updates as Record<string, unknown>,
  });
  res.json(ticket);
});

export default router;
