import { integer, pgTable, real, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { propertiesTable } from "./properties";
import { usersTable } from "./users";

export const propertyPricingRulesTable = pgTable("property_pricing_rules", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id, { onDelete: "cascade" }),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  ruleType: text("rule_type").notNull().default("weekend"),
  label: text("label"),
  pricePerNight: real("price_per_night"),
  discountPercent: real("discount_percent"),
  minNights: integer("min_nights").notNull().default(1),
  startDate: text("start_date"),
  endDate: text("end_date"),
  daysOfWeek: text("days_of_week"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPropertyPricingRuleSchema = createInsertSchema(propertyPricingRulesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertPropertyPricingRule = z.infer<typeof insertPropertyPricingRuleSchema>;
export type PropertyPricingRule = typeof propertyPricingRulesTable.$inferSelect;
