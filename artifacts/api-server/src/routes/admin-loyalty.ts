import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import {
  db,
  loyaltyTiersTable,
  rewardTransactionsTable,
  userLoyaltyProfilesTable,
} from "@workspace/db";
import { currentUserId, requireRole } from "../middleware/auth";
import {
  ensureDefaultLoyaltyTiers,
  getLoyaltyOverview,
  manualAdjustReward,
} from "../lib/loyalty-service";

const router: IRouter = Router();

type TierPayload = Partial<typeof loyaltyTiersTable.$inferInsert>;

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function validateTierPayload(body: Record<string, unknown>, partial = false): { data?: TierPayload; error?: string } {
  const data: TierPayload = {};
  const requiredStrings = ["slug", "nameEn", "nameAr"] as const;

  for (const key of requiredStrings) {
    if (body[key] === undefined && partial) continue;
    if (typeof body[key] !== "string" || String(body[key]).trim().length === 0) {
      return { error: `${key} is required` };
    }
    data[key] = String(body[key]).trim();
  }

  if (data.slug && !/^[a-z0-9-]{2,64}$/.test(data.slug)) {
    return { error: "slug must be 2-64 lowercase letters, numbers, or hyphens" };
  }

  const numericKeys = [
    "requiredCompletedBookings",
    "requiredYearlySpend",
    "requiredLifetimeSpend",
    "rewardPercentage",
    "maxRedemptionPercentage",
    "sortOrder",
  ] as const;

  for (const key of numericKeys) {
    if (body[key] === undefined && partial) continue;
    const fallback = key === "maxRedemptionPercentage" ? 10 : 0;
    const value = asNumber(body[key], fallback);
    if (value < 0 || (["rewardPercentage", "maxRedemptionPercentage"].includes(key) && value > 100)) {
      return { error: `${key} is out of range` };
    }
    data[key] = key === "requiredCompletedBookings" || key === "sortOrder" ? Math.trunc(value) : value;
  }

  if (body.benefits !== undefined) data.benefits = Array.isArray(body.benefits) ? body.benefits as Array<Record<string, unknown>> : [];
  if (body.icon !== undefined) data.icon = body.icon === null ? null : String(body.icon);
  if (body.color !== undefined) data.color = body.color === null ? null : String(body.color);
  if (body.isInviteOnly !== undefined || !partial) data.isInviteOnly = asBoolean(body.isInviteOnly, false);
  if (body.isActive !== undefined || !partial) data.isActive = asBoolean(body.isActive, true);

  return { data };
}

router.get("/admin/loyalty/overview", requireRole("super_admin"), async (_req, res): Promise<void> => {
  res.json(await getLoyaltyOverview());
});

router.get("/admin/loyalty/dashboard", requireRole("super_admin"), async (_req, res): Promise<void> => {
  await ensureDefaultLoyaltyTiers();
  const overview = await getLoyaltyOverview();
  const tiers = await db.select().from(loyaltyTiersTable).orderBy(loyaltyTiersTable.sortOrder);
  const transactions = await db
    .select()
    .from(rewardTransactionsTable)
    .orderBy(desc(rewardTransactionsTable.createdAt))
    .limit(20);
  const profiles = await db
    .select({
      userId: userLoyaltyProfilesTable.userId,
      availableCredit: userLoyaltyProfilesTable.availableCreditAmount,
      lifetimeSpend: userLoyaltyProfilesTable.lifetimeSpend,
      tierName: loyaltyTiersTable.nameEn,
      tierSlug: loyaltyTiersTable.slug,
      userName: sql<string>`(select name from users where id = ${userLoyaltyProfilesTable.userId})`,
    })
    .from(userLoyaltyProfilesTable)
    .leftJoin(loyaltyTiersTable, eq(userLoyaltyProfilesTable.currentTierId, loyaltyTiersTable.id))
    .orderBy(desc(userLoyaltyProfilesTable.availableCreditAmount))
    .limit(10);
  res.json({ overview, tiers, transactions, topProfiles: profiles });
});

router.get("/admin/loyalty/tiers", requireRole("super_admin"), async (_req, res): Promise<void> => {
  await ensureDefaultLoyaltyTiers();
  const tiers = await db
    .select()
    .from(loyaltyTiersTable)
    .orderBy(loyaltyTiersTable.sortOrder);
  res.json(tiers);
});

router.post("/admin/loyalty/tiers", requireRole("super_admin"), async (req, res): Promise<void> => {
  const parsed = validateTierPayload(req.body ?? {});
  if (parsed.error || !parsed.data) {
    res.status(400).json({ error: parsed.error ?? "Invalid tier payload" });
    return;
  }

  const [tier] = await db
    .insert(loyaltyTiersTable)
    .values(parsed.data as typeof loyaltyTiersTable.$inferInsert)
    .returning();
  res.status(201).json(tier);
});

router.put("/admin/loyalty/tiers/:id", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid tier ID" });
    return;
  }

  const parsed = validateTierPayload(req.body ?? {}, true);
  if (parsed.error || !parsed.data) {
    res.status(400).json({ error: parsed.error ?? "Invalid tier payload" });
    return;
  }

  const [tier] = await db
    .update(loyaltyTiersTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(loyaltyTiersTable.id, id))
    .returning();
  if (!tier) {
    res.status(404).json({ error: "Tier not found" });
    return;
  }

  res.json(tier);
});

router.get("/admin/loyalty/profiles", requireRole("super_admin"), async (_req, res): Promise<void> => {
  const profiles = await db
    .select()
    .from(userLoyaltyProfilesTable)
    .orderBy(desc(userLoyaltyProfilesTable.updatedAt));
  res.json(profiles);
});

router.get("/admin/loyalty/transactions", requireRole("super_admin"), async (req, res): Promise<void> => {
  const limit = Math.min(Number(req.query.limit ?? 100), 250);
  const transactions = await db
    .select()
    .from(rewardTransactionsTable)
    .orderBy(desc(rewardTransactionsTable.createdAt))
    .limit(limit);
  res.json(transactions);
});

router.post("/admin/loyalty/manual-adjustment", requireRole("super_admin"), async (req, res): Promise<void> => {
  const userId = Number(req.body?.userId);
  const amount = Number(req.body?.amount);
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (!Number.isInteger(userId) || userId <= 0 || !Number.isFinite(amount) || reason.length < 3) {
    res.status(400).json({ error: "userId, amount, and a reason of at least 3 characters are required" });
    return;
  }

  try {
    const transaction = await manualAdjustReward({
      adminUserId: currentUserId(req),
      targetUserId: userId,
      amount,
      reason,
      internalNote: typeof req.body?.internalNote === "string" ? req.body.internalNote : undefined,
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });
    res.status(201).json(transaction);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Manual adjustment failed";
    res.status(400).json({ error: message });
  }
});

export default router;
