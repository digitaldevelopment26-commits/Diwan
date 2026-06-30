import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const ownerNotificationsTable = pgTable("owner_notifications", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  notificationType: text("notification_type").notNull(),
  titleKey: text("title_key").notNull(),
  bodyKey: text("body_key"),
  href: text("href"),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("owner_notifications_dedup_idx").on(
    table.ownerId,
    table.notificationType,
    table.entityId,
  ),
]);

export const insertOwnerNotificationSchema = createInsertSchema(ownerNotificationsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertOwnerNotification = z.infer<typeof insertOwnerNotificationSchema>;
export type OwnerNotification = typeof ownerNotificationsTable.$inferSelect;
