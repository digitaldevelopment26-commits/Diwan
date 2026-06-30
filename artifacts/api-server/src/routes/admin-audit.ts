import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import {
  db, adminAuditLogsTable, loyaltyAuditLogsTable, usersTable,
} from "@workspace/db";
import { requireRole } from "../middleware/auth";

const router: IRouter = Router();

router.get("/admin/audit/overview", requireRole("super_admin"), async (req, res): Promise<void> => {
  const actionFilter = typeof req.query.action === "string" ? req.query.action : "all";
  const limit = Math.min(Number(req.query.limit ?? 150), 300);

  const adminLogs = await db
    .select({
      id: adminAuditLogsTable.id,
      source: sql<string>`'admin'`,
      action: adminAuditLogsTable.action,
      entityType: adminAuditLogsTable.entityType,
      entityId: adminAuditLogsTable.entityId,
      summary: adminAuditLogsTable.summary,
      adminName: usersTable.name,
      createdAt: adminAuditLogsTable.createdAt,
    })
    .from(adminAuditLogsTable)
    .leftJoin(usersTable, eq(adminAuditLogsTable.adminUserId, usersTable.id))
    .orderBy(desc(adminAuditLogsTable.createdAt))
    .limit(limit);

  const loyaltyLogs = await db
    .select({
      id: loyaltyAuditLogsTable.id,
      source: sql<string>`'loyalty'`,
      action: loyaltyAuditLogsTable.action,
      entityType: loyaltyAuditLogsTable.entityType,
      entityId: loyaltyAuditLogsTable.entityId,
      summary: loyaltyAuditLogsTable.reason,
      adminName: sql<string>`(select name from users where id = ${loyaltyAuditLogsTable.actorUserId})`,
      createdAt: loyaltyAuditLogsTable.createdAt,
    })
    .from(loyaltyAuditLogsTable)
    .orderBy(desc(loyaltyAuditLogsTable.createdAt))
    .limit(limit);

  const merged = [...adminLogs, ...loyaltyLogs]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .filter((row) => actionFilter === "all" || row.action.includes(actionFilter));

  const [adminCount] = await db.select({ count: sql<number>`count(*)::int` }).from(adminAuditLogsTable);
  const [loyaltyCount] = await db.select({ count: sql<number>`count(*)::int` }).from(loyaltyAuditLogsTable);
  const stats = {
    total: (adminCount?.count ?? 0) + (loyaltyCount?.count ?? 0),
    today: merged.filter((l) => {
      const d = new Date(l.createdAt);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    }).length,
  };

  const actionBreakdown = await db
    .select({
      action: adminAuditLogsTable.action,
      count: sql<number>`count(*)::int`,
    })
    .from(adminAuditLogsTable)
    .groupBy(adminAuditLogsTable.action)
    .orderBy(sql`count(*) desc`)
    .limit(12);

  res.json({ stats, actionBreakdown, logs: merged });
});

export default router;
