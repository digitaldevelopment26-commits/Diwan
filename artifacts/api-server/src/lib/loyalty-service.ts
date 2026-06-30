import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  bookingsTable,
  db,
  loyaltyAuditLogsTable,
  loyaltyTiersTable,
  rewardTransactionsTable,
  userLoyaltyProfilesTable,
  usersTable,
} from "@workspace/db";

const DEFAULT_CURRENCY = "OMR";
const DEFAULT_EXPIRY_MONTHS = Number(process.env["LOYALTY_CREDIT_EXPIRY_MONTHS"] ?? "12");

export const LOYALTY_PROGRAM_NAME = {
  en: process.env["LOYALTY_PROGRAM_NAME_EN"] ?? "Diwan Rewards",
  ar: process.env["LOYALTY_PROGRAM_NAME_AR"] ?? "مكافآت ديوان",
};

const DEFAULT_TIERS = [
  {
    slug: "member",
    nameEn: "Member",
    nameAr: "عضو",
    requiredCompletedBookings: 0,
    requiredYearlySpend: 0,
    requiredLifetimeSpend: 0,
    rewardPercentage: 2,
    maxRedemptionPercentage: 10,
    icon: "sparkles",
    color: "#2563eb",
    sortOrder: 0,
    benefits: [
      { en: "Earn credit on paid bookings", ar: "اكسب رصيدا على الحجوزات المدفوعة" },
    ],
  },
  {
    slug: "silver",
    nameEn: "Silver",
    nameAr: "فضي",
    requiredCompletedBookings: 3,
    requiredYearlySpend: 250,
    requiredLifetimeSpend: 500,
    rewardPercentage: 3,
    maxRedemptionPercentage: 12,
    icon: "medal",
    color: "#64748b",
    sortOrder: 10,
    benefits: [
      { en: "Higher earning rate", ar: "نسبة مكافآت أعلى" },
      { en: "Priority support", ar: "دعم بأولوية" },
    ],
  },
  {
    slug: "gold",
    nameEn: "Gold",
    nameAr: "ذهبي",
    requiredCompletedBookings: 7,
    requiredYearlySpend: 750,
    requiredLifetimeSpend: 1500,
    rewardPercentage: 5,
    maxRedemptionPercentage: 15,
    icon: "crown",
    color: "#ca8a04",
    sortOrder: 20,
    benefits: [
      { en: "Premium earning rate", ar: "نسبة مكافآت مميزة" },
      { en: "Seasonal offers", ar: "عروض موسمية" },
    ],
  },
  {
    slug: "platinum",
    nameEn: "Platinum",
    nameAr: "بلاتيني",
    requiredCompletedBookings: 15,
    requiredYearlySpend: 2000,
    requiredLifetimeSpend: 5000,
    rewardPercentage: 7,
    maxRedemptionPercentage: 20,
    icon: "gem",
    color: "#0f766e",
    sortOrder: 30,
    benefits: [
      { en: "Top earning rate", ar: "أعلى نسبة مكافآت" },
      { en: "Invite-only campaigns", ar: "حملات حصرية بالدعوة" },
    ],
  },
];

function roundMoney(amount: number): number {
  return Number(amount.toFixed(3));
}

function expiryDateFromNow(): Date {
  const date = new Date();
  date.setMonth(date.getMonth() + DEFAULT_EXPIRY_MONTHS);
  return date;
}

function generateReferralCode(userId: number, name?: string | null): string {
  const prefix = (name ?? "DW")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase()
    .padEnd(2, "D");
  return `${prefix}${userId}${randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function ensureDefaultLoyaltyTiers(): Promise<void> {
  await db.insert(loyaltyTiersTable).values(DEFAULT_TIERS).onConflictDoNothing();
}

export async function listActiveLoyaltyTiers() {
  await ensureDefaultLoyaltyTiers();
  return db
    .select()
    .from(loyaltyTiersTable)
    .where(eq(loyaltyTiersTable.isActive, true))
    .orderBy(asc(loyaltyTiersTable.sortOrder));
}

async function getDefaultTierId(): Promise<number> {
  await ensureDefaultLoyaltyTiers();
  const [tier] = await db
    .select({ id: loyaltyTiersTable.id })
    .from(loyaltyTiersTable)
    .where(eq(loyaltyTiersTable.slug, "member"));
  if (!tier) throw new Error("Default loyalty tier is missing");
  return tier.id;
}

export async function getOrCreateLoyaltyProfile(userId: number) {
  await ensureDefaultLoyaltyTiers();
  const [existing] = await db
    .select()
    .from(userLoyaltyProfilesTable)
    .where(eq(userLoyaltyProfilesTable.userId, userId));

  if (!existing) {
    const [user] = await db
      .select({ name: usersTable.name })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    if (!user) throw new Error("User not found");

    const tierId = await getDefaultTierId();
    await db
      .insert(userLoyaltyProfilesTable)
      .values({
        userId,
        currentTierId: tierId,
        referralCode: generateReferralCode(userId, user.name),
      })
      .onConflictDoNothing();
  }

  const [profile] = await db
    .select()
    .from(userLoyaltyProfilesTable)
    .where(eq(userLoyaltyProfilesTable.userId, userId));
  if (!profile) throw new Error("Loyalty profile could not be created");

  const [currentTier] = profile.currentTierId
    ? await db.select().from(loyaltyTiersTable).where(eq(loyaltyTiersTable.id, profile.currentTierId))
    : [];
  const [nextTier] = profile.nextTierId
    ? await db.select().from(loyaltyTiersTable).where(eq(loyaltyTiersTable.id, profile.nextTierId))
    : [];

  return { profile, currentTier, nextTier };
}

export async function getRewardTransactionsForUser(userId: number, limit = 50) {
  return db
    .select()
    .from(rewardTransactionsTable)
    .where(eq(rewardTransactionsTable.userId, userId))
    .orderBy(desc(rewardTransactionsTable.createdAt))
    .limit(limit);
}

export async function createPendingRewardForPaidBooking(bookingId: number): Promise<void> {
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId));
  if (!booking || booking.paymentStatus !== "paid") return;

  const [{ profile, currentTier }, [existing]] = await Promise.all([
    getOrCreateLoyaltyProfile(booking.userId),
    db
      .select({ id: rewardTransactionsTable.id })
      .from(rewardTransactionsTable)
      .where(and(
        eq(rewardTransactionsTable.bookingId, booking.id),
        eq(rewardTransactionsTable.type, "booking_reward"),
      )),
  ]);
  if (existing) return;

  const rewardPercentage = currentTier?.rewardPercentage ?? 0;
  const eligibleAmount = booking.totalAmount > 0 ? booking.totalAmount : booking.totalPrice;
  const rewardAmount = roundMoney((eligibleAmount * rewardPercentage) / 100);
  if (rewardAmount <= 0 || profile.isFrozen) return;

  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(rewardTransactionsTable)
      .values({
        userId: booking.userId,
        bookingId: booking.id,
        type: "booking_reward",
        status: "pending",
        amount: rewardAmount,
        currency: booking.currency ?? DEFAULT_CURRENCY,
        descriptionEn: `Reward from booking #${booking.id}`,
        descriptionAr: `مكافأة من الحجز رقم ${booking.id}`,
        earnedAt: new Date(),
        expiresAt: expiryDateFromNow(),
      })
      .onConflictDoNothing()
      .returning({ id: rewardTransactionsTable.id });

    if (!created) return;

    await tx
      .update(userLoyaltyProfilesTable)
      .set({
        pendingCreditAmount: sql`${userLoyaltyProfilesTable.pendingCreditAmount} + ${rewardAmount}`,
        updatedAt: new Date(),
      })
      .where(eq(userLoyaltyProfilesTable.userId, booking.userId));
  });
}

export async function manualAdjustReward(input: {
  adminUserId: number;
  targetUserId: number;
  amount: number;
  reason: string;
  internalNote?: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const amount = roundMoney(input.amount);
  if (amount === 0) throw new Error("Adjustment amount cannot be zero");

  const { profile } = await getOrCreateLoyaltyProfile(input.targetUserId);
  const nextAvailable = roundMoney(Math.max(0, profile.availableCreditAmount + amount));
  const actualDelta = roundMoney(nextAvailable - profile.availableCreditAmount);
  if (actualDelta === 0) {
    throw new Error("Adjustment does not change the available credit balance");
  }

  return db.transaction(async (tx) => {
    const [transaction] = await tx
      .insert(rewardTransactionsTable)
      .values({
        userId: input.targetUserId,
        type: amount > 0 ? "manual_credit" : "manual_debit",
        status: "active",
        amount: actualDelta,
        currency: DEFAULT_CURRENCY,
        descriptionEn: input.reason,
        descriptionAr: input.reason,
        internalNote: input.internalNote,
        activatedAt: new Date(),
        createdByAdminId: input.adminUserId,
      })
      .returning();

    await tx
      .update(userLoyaltyProfilesTable)
      .set({
        availableCreditAmount: nextAvailable,
        updatedAt: new Date(),
      })
      .where(eq(userLoyaltyProfilesTable.userId, input.targetUserId));

    await tx.insert(loyaltyAuditLogsTable).values({
      actorUserId: input.adminUserId,
      targetUserId: input.targetUserId,
      action: amount > 0 ? "manual_credit" : "manual_debit",
      entityType: "reward_transaction",
      entityId: transaction.id,
      oldValue: { availableCreditAmount: profile.availableCreditAmount },
      newValue: { availableCreditAmount: nextAvailable, requestedAmount: amount, appliedAmount: actualDelta },
      reason: input.reason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return transaction;
  });
}

export async function getLoyaltyOverview() {
  await ensureDefaultLoyaltyTiers();
  const [profileCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(userLoyaltyProfilesTable);
  const [activeCredit] = await db
    .select({ total: sql<number>`coalesce(sum(${userLoyaltyProfilesTable.availableCreditAmount}), 0)::float` })
    .from(userLoyaltyProfilesTable);
  const [pendingCredit] = await db
    .select({ total: sql<number>`coalesce(sum(${userLoyaltyProfilesTable.pendingCreditAmount}), 0)::float` })
    .from(userLoyaltyProfilesTable);

  return {
    programName: LOYALTY_PROGRAM_NAME,
    members: profileCount?.count ?? 0,
    availableCreditAmount: activeCredit?.total ?? 0,
    pendingCreditAmount: pendingCredit?.total ?? 0,
  };
}
