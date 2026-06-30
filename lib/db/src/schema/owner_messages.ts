import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { ownerMessageThreadsTable } from "./owner_message_threads";
import { usersTable } from "./users";

export const ownerMessagesTable = pgTable("owner_messages", {
  id: serial("id").primaryKey(),
  threadId: integer("thread_id").notNull().references(() => ownerMessageThreadsTable.id, { onDelete: "cascade" }),
  senderId: integer("sender_id").references(() => usersTable.id),
  senderRole: text("sender_role").notNull().default("owner"),
  body: text("body").notNull(),
  isInternal: boolean("is_internal").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOwnerMessageSchema = createInsertSchema(ownerMessagesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertOwnerMessage = z.infer<typeof insertOwnerMessageSchema>;
export type OwnerMessage = typeof ownerMessagesTable.$inferSelect;
