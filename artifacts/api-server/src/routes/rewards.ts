import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { bookingsTable, db } from "@workspace/db";
import { currentUserId, requireAuth } from "../middleware/auth";
import {
  getOrCreateLoyaltyProfile,
  getRewardTransactionsForUser,
  listActiveLoyaltyTiers,
  LOYALTY_PROGRAM_NAME,
} from "../lib/loyalty-service";

const router: IRouter = Router();

router.get("/rewards/profile", requireAuth, async (req, res): Promise<void> => {
  const userId = currentUserId(req);
  const [{ profile, currentTier, nextTier }, tiers] = await Promise.all([
    getOrCreateLoyaltyProfile(userId),
    listActiveLoyaltyTiers(),
  ]);

  res.json({
    programName: LOYALTY_PROGRAM_NAME,
    profile,
    currentTier,
    nextTier,
    tiers,
    balances: {
      available: profile.availableCreditAmount,
      pending: profile.pendingCreditAmount,
      redeemed: profile.redeemedCreditAmount,
      expired: profile.expiredCreditAmount,
      frozen: profile.frozenCreditAmount,
      currency: "OMR",
    },
  });
});

router.get("/rewards/transactions", requireAuth, async (req, res): Promise<void> => {
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const transactions = await getRewardTransactionsForUser(currentUserId(req), limit);
  res.json(transactions);
});

router.get("/rewards/referral", requireAuth, async (req, res): Promise<void> => {
  const { profile } = await getOrCreateLoyaltyProfile(currentUserId(req));
  res.json({ referralCode: profile.referralCode, programName: LOYALTY_PROGRAM_NAME });
});

router.post("/rewards/apply-credit-preview", requireAuth, async (req, res): Promise<void> => {
  const bookingId = Number(req.body?.bookingId);
  const requestedAmount = req.body?.requestedAmount === undefined ? undefined : Number(req.body.requestedAmount);
  if (!Number.isInteger(bookingId) || bookingId <= 0 || (requestedAmount !== undefined && requestedAmount <= 0)) {
    res.status(400).json({ error: "bookingId must be a positive integer and requestedAmount must be positive when provided" });
    return;
  }

  const userId = currentUserId(req);
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId));
  if (!booking || booking.userId !== userId) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const { profile, currentTier } = await getOrCreateLoyaltyProfile(userId);
  const bookingAmount = booking.totalAmount > 0 ? booking.totalAmount : booking.totalPrice;
  const maxByTier = Number((bookingAmount * ((currentTier?.maxRedemptionPercentage ?? 10) / 100)).toFixed(3));
  const maxUsable = Number(Math.min(profile.availableCreditAmount, maxByTier).toFixed(3));
  const requested = requestedAmount ?? maxUsable;
  const appliedAmount = Number(Math.min(requested, maxUsable).toFixed(3));

  res.json({
    currency: booking.currency ?? "OMR",
    bookingAmount,
    availableCreditAmount: profile.availableCreditAmount,
    maxRedemptionPercentage: currentTier?.maxRedemptionPercentage ?? 10,
    maxUsable,
    requestedAmount: requested,
    appliedAmount,
    payableAmount: Number(Math.max(0, bookingAmount - appliedAmount).toFixed(3)),
  });
});

export default router;
