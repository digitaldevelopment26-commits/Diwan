import { boolean, integer, pgTable, real, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const ownerPromotionsTable = pgTable("owner_promotions", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  titleAr: text("title_ar"),
  promotionType: text("promotion_type").notNull().default("percentage"),
  discountPercent: real("discount_percent"),
  fixedDiscount: real("fixed_discount"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  minNights: integer("min_nights").notNull().default(1),
  maxRedemptions: integer("max_redemptions"),
  redemptionCount: integer("redemption_count").notNull().default(0),
  stackable: boolean("stackable").notNull().default(false),
  fundedBy: text("funded_by").notNull().default("owner"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOwnerPromotionSchema = createInsertSchema(ownerPromotionsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  redemptionCount: true,
});
export type InsertOwnerPromotion = z.infer<typeof insertOwnerPromotionSchema>;
export type OwnerPromotion = typeof ownerPromotionsTable.$inferSelect;
