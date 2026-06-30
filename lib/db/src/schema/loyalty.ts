import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { bookingsTable } from "./bookings";

export const loyaltyTiersTable = pgTable("loyalty_tiers", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  requiredCompletedBookings: integer("required_completed_bookings").notNull().default(0),
  requiredYearlySpend: real("required_yearly_spend").notNull().default(0),
  requiredLifetimeSpend: real("required_lifetime_spend").notNull().default(0),
  rewardPercentage: real("reward_percentage").notNull().default(0),
  maxRedemptionPercentage: real("max_redemption_percentage").notNull().default(10),
  benefits: jsonb("benefits").$type<Array<Record<string, unknown>>>().notNull().default([]),
  icon: text("icon"),
  color: text("color"),
  isInviteOnly: boolean("is_invite_only").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("loyalty_tiers_slug_idx").on(table.slug),
  index("loyalty_tiers_active_sort_idx").on(table.isActive, table.sortOrder),
]);

export const userLoyaltyProfilesTable = pgTable("user_loyalty_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  currentTierId: integer("current_tier_id").references(() => loyaltyTiersTable.id),
  nextTierId: integer("next_tier_id").references(() => loyaltyTiersTable.id),
  completedBookingsCount: integer("completed_bookings_count").notNull().default(0),
  yearlySpend: real("yearly_spend").notNull().default(0),
  lifetimeSpend: real("lifetime_spend").notNull().default(0),
  availableCreditAmount: real("available_credit_amount").notNull().default(0),
  pendingCreditAmount: real("pending_credit_amount").notNull().default(0),
  redeemedCreditAmount: real("redeemed_credit_amount").notNull().default(0),
  expiredCreditAmount: real("expired_credit_amount").notNull().default(0),
  frozenCreditAmount: real("frozen_credit_amount").notNull().default(0),
  nextTierProgressPercentage: real("next_tier_progress_percentage").notNull().default(0),
  isFrozen: boolean("is_frozen").notNull().default(false),
  frozenReason: text("frozen_reason"),
  referralCode: text("referral_code").notNull(),
  lastCalculatedAt: timestamp("last_calculated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("user_loyalty_profiles_user_id_idx").on(table.userId),
  uniqueIndex("user_loyalty_profiles_referral_code_idx").on(table.referralCode),
  index("user_loyalty_profiles_tier_idx").on(table.currentTierId),
]);

export const rewardTransactionsTable = pgTable("reward_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  bookingId: integer("booking_id").references(() => bookingsTable.id),
  relatedUserId: integer("related_user_id").references(() => usersTable.id),
  campaignId: integer("campaign_id"),
  voucherId: integer("voucher_id"),
  referralId: integer("referral_id"),
  type: text("type").notNull(),
  status: text("status").notNull(),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("OMR"),
  descriptionEn: text("description_en"),
  descriptionAr: text("description_ar"),
  internalNote: text("internal_note"),
  earnedAt: timestamp("earned_at", { withTimezone: true }),
  activatedAt: timestamp("activated_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
  reversedAt: timestamp("reversed_at", { withTimezone: true }),
  createdByAdminId: integer("created_by_admin_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("reward_transactions_booking_type_idx").on(table.bookingId, table.type),
  index("reward_transactions_user_created_at_idx").on(table.userId, table.createdAt),
  index("reward_transactions_booking_idx").on(table.bookingId),
  index("reward_transactions_status_idx").on(table.status),
]);

export const referralsTable = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerUserId: integer("referrer_user_id").notNull().references(() => usersTable.id),
  referredUserId: integer("referred_user_id").references(() => usersTable.id),
  referralCode: text("referral_code").notNull(),
  status: text("status").notNull().default("pending"),
  rewardAmount: real("reward_amount").notNull().default(0),
  currency: text("currency").notNull().default("OMR"),
  firstBookingId: integer("first_booking_id").references(() => bookingsTable.id),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("referrals_referrer_idx").on(table.referrerUserId),
  index("referrals_code_idx").on(table.referralCode),
  index("referrals_status_idx").on(table.status),
]);

export const loyaltyAuditLogsTable = pgTable("loyalty_audit_logs", {
  id: serial("id").primaryKey(),
  actorUserId: integer("actor_user_id").references(() => usersTable.id),
  targetUserId: integer("target_user_id").references(() => usersTable.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id"),
  oldValue: jsonb("old_value").$type<Record<string, unknown>>(),
  newValue: jsonb("new_value").$type<Record<string, unknown>>(),
  reason: text("reason"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("loyalty_audit_logs_actor_idx").on(table.actorUserId),
  index("loyalty_audit_logs_target_idx").on(table.targetUserId),
  index("loyalty_audit_logs_created_at_idx").on(table.createdAt),
]);

export const insertLoyaltyTierSchema = createInsertSchema(loyaltyTiersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertRewardTransactionSchema = createInsertSchema(rewardTransactionsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type LoyaltyTier = typeof loyaltyTiersTable.$inferSelect;
export type UserLoyaltyProfile = typeof userLoyaltyProfilesTable.$inferSelect;
export type RewardTransaction = typeof rewardTransactionsTable.$inferSelect;
export type Referral = typeof referralsTable.$inferSelect;
export type LoyaltyAuditLog = typeof loyaltyAuditLogsTable.$inferSelect;
export type InsertLoyaltyTier = z.infer<typeof insertLoyaltyTierSchema>;
export type InsertRewardTransaction = z.infer<typeof insertRewardTransactionSchema>;
