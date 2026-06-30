import { pgTable, text, serial, timestamp, boolean, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { propertiesTable } from "./properties";

export const policiesTable = pgTable("policies", {
  id: serial("id").primaryKey(),
  slug: text("slug").unique().notNull(),
  category: text("category").notNull(), // 'checkin' | 'reservation' | 'cancellation'
  titleEn: text("title_en").notNull(),
  titleAr: text("title_ar").notNull(),
  descriptionEn: text("description_en").notNull(),
  descriptionAr: text("description_ar").notNull(),
  isMandatory: boolean("is_mandatory").notNull().default(false),
  isHostEditable: boolean("is_host_editable").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const propertyPoliciesTable = pgTable("property_policies", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id, { onDelete: "cascade" }),
  policyId: integer("policy_id").notNull().references(() => policiesTable.id, { onDelete: "cascade" }),
  customDescriptionEn: text("custom_description_en"),
  customDescriptionAr: text("custom_description_ar"),
  isEnabled: boolean("is_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("uq_property_policy").on(t.propertyId, t.policyId),
]);

export const insertPolicySchema = createInsertSchema(policiesTable).omit({ id: true, createdAt: true });
export type InsertPolicy = z.infer<typeof insertPolicySchema>;
export type Policy = typeof policiesTable.$inferSelect;

export const insertPropertyPolicySchema = createInsertSchema(propertyPoliciesTable).omit({ id: true, createdAt: true });
export type InsertPropertyPolicy = z.infer<typeof insertPropertyPolicySchema>;
export type PropertyPolicy = typeof propertyPoliciesTable.$inferSelect;
