import { and, eq, sql } from "drizzle-orm";
import { db, bookingsTable, ownerPayoutsTable, propertiesTable } from "@workspace/db";

export const COMMISSION_RATE = 0.12;

export async function syncOwnerPayouts(): Promise<void> {
  const eligible = await db
    .select({
      bookingId: bookingsTable.id,
      ownerId: propertiesTable.ownerId,
      propertyId: bookingsTable.propertyId,
      gross: bookingsTable.totalPrice,
      serviceFee: bookingsTable.serviceFee,
    })
    .from(bookingsTable)
    .innerJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(and(
      sql`${propertiesTable.ownerId} IS NOT NULL`,
      eq(bookingsTable.paymentStatus, "paid"),
      sql`${bookingsTable.status} NOT IN ('cancelled', 'expired')`,
    ));

  for (const row of eligible) {
    if (!row.ownerId) continue;
    const commission = row.serviceFee && row.serviceFee > 0
      ? row.serviceFee
      : Math.round(row.gross * COMMISSION_RATE * 1000) / 1000;
    const net = Math.max(0, Math.round((row.gross - commission) * 1000) / 1000);
    await db.insert(ownerPayoutsTable).values({
      bookingId: row.bookingId,
      ownerId: row.ownerId,
      propertyId: row.propertyId,
      grossAmount: row.gross,
      commissionAmount: commission,
      netAmount: net,
      status: "pending",
      bankStatus: "on_file",
    }).onConflictDoNothing();
  }
}
