import type { Request, Response, NextFunction, RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db, propertiesTable } from "@workspace/db";

export type AppRole = "customer" | "owner" | "super_admin";

export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
};

export function requireRole(...roles: AppRole[]): RequestHandler {
  return (req, res, next) => {
    if (!req.session.userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!roles.includes(req.session.role as AppRole)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    next();
  };
}

export function currentUserId(req: Request): number {
  return Number(req.session.userId);
}

export function isSuperAdmin(req: Request): boolean {
  return req.session.role === "super_admin";
}

export async function canManageProperty(
  req: Request,
  res: Response,
  propertyId: number,
): Promise<boolean> {
  if (isSuperAdmin(req)) return true;

  const [property] = await db
    .select({ ownerId: propertiesTable.ownerId })
    .from(propertiesTable)
    .where(eq(propertiesTable.id, propertyId));

  if (!property) {
    res.status(404).json({ error: "Property not found" });
    return false;
  }

  if (property.ownerId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }

  return true;
}

export function asyncHandler<TReq extends Request = Request>(
  handler: (req: TReq, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void handler(req as TReq, res, next).catch(next);
  };
}
