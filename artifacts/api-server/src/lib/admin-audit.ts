import type { Request } from "express";
import { db, adminAuditLogsTable } from "@workspace/db";

export async function logAdminAudit(
  req: Request,
  entry: {
    adminUserId?: number | null;
    action: string;
    entityType: string;
    entityId?: number | null;
    summary: string;
    oldValue?: Record<string, unknown>;
    newValue?: Record<string, unknown>;
  },
): Promise<void> {
  const adminUserId = entry.adminUserId ?? req.session?.userId ?? null;
  await db.insert(adminAuditLogsTable).values({
    adminUserId: adminUserId ?? undefined,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? undefined,
    summary: entry.summary,
    oldValue: entry.oldValue,
    newValue: entry.newValue,
    ipAddress: req.ip,
  });
}
