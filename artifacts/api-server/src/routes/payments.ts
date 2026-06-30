import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and } from "drizzle-orm";
import { db, paymentsTable, bookingsTable, paymentSettingsTable, paymentWebhookEventsTable } from "@workspace/db";
import { sendBookingConfirmation } from "../notifications";
import { canManageProperty, requireAuth, requireRole } from "../middleware/auth";
import {
  assertBookingTransition,
  expireBookingIfNeeded,
  getHoldExpiresAt,
  hasAvailabilityConflict,
} from "../lib/booking-lifecycle";
import { createPaymentProvider, type VerifiedWebhookEvent } from "../lib/payment-provider";
import { createPendingRewardForPaidBooking } from "../lib/loyalty-service";

const router: IRouter = Router();

// ─── Helper: load all payment settings as a key→value map ───────────────────
async function getPaymentSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(paymentSettingsTable);
  const map: Record<string, string> = {
    gateway: "thawani",
    test_mode: "true",
    currency: "OMR",
    commission_pct: "0",
    service_fee: "2.500",
  };
  for (const row of rows) map[row.key] = row.value;
  return map;
}

async function canAccessBooking(
  req: Request,
  res: Response,
  booking: typeof bookingsTable.$inferSelect,
): Promise<boolean> {
  if (req.session.role === "super_admin") return true;
  if (req.session.role === "customer" && booking.userId === req.session.userId) return true;
  if (req.session.role === "owner") return canManageProperty(req, res, booking.propertyId);

  res.status(403).json({ error: "Forbidden" });
  return false;
}

async function applyVerifiedPaymentEvent(event: VerifiedWebhookEvent): Promise<void> {
  await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(paymentsTable).where(eq(paymentsTable.id, event.paymentId));
    if (!payment || payment.bookingId !== event.bookingId) {
      throw new Error("Payment does not match webhook booking");
    }

    const [booking] = await tx.select().from(bookingsTable).where(eq(bookingsTable.id, event.bookingId));
    if (!booking) {
      throw new Error("Booking not found for webhook payment");
    }

    if (event.eventType === "payment.paid") {
      if (payment.status !== "paid") {
        await tx.update(paymentsTable).set({
          status: "paid",
          paidAt: new Date(),
          transactionRef: event.transactionRef ?? payment.transactionRef,
        }).where(eq(paymentsTable.id, payment.id));
      }
      if (booking.status !== "confirmed") {
        assertBookingTransition(booking.status, "confirmed");
        await tx.update(bookingsTable).set({
          status: "confirmed",
          paymentStatus: "paid",
          paymentSessionId: event.transactionRef ?? booking.paymentSessionId,
        }).where(eq(bookingsTable.id, booking.id));
      }
      return;
    }

    if (event.eventType === "payment.failed") {
      await tx.update(paymentsTable).set({ status: "failed", paidAt: null }).where(eq(paymentsTable.id, payment.id));
      if (booking.status !== "payment_failed") {
        assertBookingTransition(booking.status, "payment_failed");
        await tx.update(bookingsTable).set({ status: "payment_failed", paymentStatus: "failed" }).where(eq(bookingsTable.id, booking.id));
      }
      return;
    }

    if (event.eventType === "payment.cancelled") {
      await tx.update(paymentsTable).set({ status: "cancelled", paidAt: null }).where(eq(paymentsTable.id, payment.id));
      if (booking.status === "held" || booking.status === "pending_payment") {
        assertBookingTransition(booking.status, "cancelled");
        await tx.update(bookingsTable).set({ status: "cancelled", paymentStatus: "cancelled" }).where(eq(bookingsTable.id, booking.id));
      }
      return;
    }

    if (event.eventType === "payment.refunded") {
      await tx.update(paymentsTable).set({ status: "refunded", paidAt: null }).where(eq(paymentsTable.id, payment.id));
      if (booking.status !== "refunded") {
        assertBookingTransition(booking.status, "refunded");
        await tx.update(bookingsTable).set({ status: "refunded", paymentStatus: "refunded" }).where(eq(bookingsTable.id, booking.id));
      }
      return;
    }

    await tx.update(paymentsTable).set({ status: "partially_refunded" }).where(eq(paymentsTable.id, payment.id));
    if (booking.status !== "partially_refunded") {
      assertBookingTransition(booking.status, "partially_refunded");
      await tx.update(bookingsTable).set({ status: "partially_refunded", paymentStatus: "partially_refunded" }).where(eq(bookingsTable.id, booking.id));
    }
  });
}

// ─── GET /payments ────────────────────────────────────────────────────────────
router.get("/payments", requireRole("super_admin"), async (req, res): Promise<void> => {
  const { bookingId, status, method } = req.query;
  const conditions = [];
  if (bookingId) conditions.push(eq(paymentsTable.bookingId, Number(bookingId)));
  if (status && typeof status === "string") conditions.push(eq(paymentsTable.status, status));
  if (method && typeof method === "string") conditions.push(eq(paymentsTable.method, method));

  const payments = await db
    .select({
      id: paymentsTable.id,
      bookingId: paymentsTable.bookingId,
      amount: paymentsTable.amount,
      currency: paymentsTable.currency,
      method: paymentsTable.method,
      status: paymentsTable.status,
      transactionRef: paymentsTable.transactionRef,
      paidAt: paymentsTable.paidAt,
      createdAt: paymentsTable.createdAt,
      booking: {
        id: bookingsTable.id,
        guestName: bookingsTable.guestName,
        guestEmail: bookingsTable.guestEmail,
        checkIn: bookingsTable.checkIn,
        checkOut: bookingsTable.checkOut,
        totalPrice: bookingsTable.totalPrice,
        serviceFee: bookingsTable.serviceFee,
        status: bookingsTable.status,
        paymentStatus: bookingsTable.paymentStatus,
      },
    })
    .from(paymentsTable)
    .leftJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  res.json(payments);
});

// ─── GET /payments/:id ────────────────────────────────────────────────────────
router.get("/payments/:id", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid payment ID" }); return; }

  const [payment] = await db
    .select({
      id: paymentsTable.id,
      bookingId: paymentsTable.bookingId,
      amount: paymentsTable.amount,
      currency: paymentsTable.currency,
      method: paymentsTable.method,
      status: paymentsTable.status,
      transactionRef: paymentsTable.transactionRef,
      paidAt: paymentsTable.paidAt,
      createdAt: paymentsTable.createdAt,
      booking: {
        id: bookingsTable.id,
        guestName: bookingsTable.guestName,
        guestEmail: bookingsTable.guestEmail,
        checkIn: bookingsTable.checkIn,
        checkOut: bookingsTable.checkOut,
        totalPrice: bookingsTable.totalPrice,
        serviceFee: bookingsTable.serviceFee,
        status: bookingsTable.status,
        paymentStatus: bookingsTable.paymentStatus,
      },
    })
    .from(paymentsTable)
    .leftJoin(bookingsTable, eq(paymentsTable.bookingId, bookingsTable.id))
    .where(eq(paymentsTable.id, id));

  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
  res.json(payment);
});

// ─── POST /payments ───────────────────────────────────────────────────────────
router.post("/payments", requireRole("super_admin"), async (req, res): Promise<void> => {
  const { bookingId, amount, currency, method, transactionRef } = req.body;
  if (!bookingId || !amount || !method) {
    res.status(400).json({ error: "Missing required fields: bookingId, amount, method" }); return;
  }
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, Number(bookingId)));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }

  const [payment] = await db.insert(paymentsTable).values({
    bookingId: Number(bookingId),
    amount: Number(amount),
    currency: currency ?? "OMR",
    method,
    status: "pending",
    transactionRef,
  }).returning();

  res.status(201).json(payment);
});

// ─── PATCH /payments/:id/status ──────────────────────────────────────────────
router.patch("/payments/:id/status", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid payment ID" }); return; }

  const { status, transactionRef } = req.body;
  const allowed = ["pending", "paid", "failed", "refunded", "cancelled"];
  if (!status || !allowed.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${allowed.join(", ")}` }); return;
  }

  const updates: Partial<typeof paymentsTable.$inferInsert> & { paidAt?: Date | null } = { status };
  if (transactionRef !== undefined) updates.transactionRef = transactionRef;
  if (status === "paid") updates.paidAt = new Date();
  if (status === "refunded" || status === "failed" || status === "cancelled") updates.paidAt = null;

  const [payment] = await db.update(paymentsTable).set(updates).where(eq(paymentsTable.id, id)).returning();
  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
  res.json(payment);
});

// ─── POST /payments/initiate ─────────────────────────────────────────────────
// Creates a payment session for a booking and returns the checkout URL.
// In production, this calls the real Thawani (or Tap / PayTabs) API.
// In test/mock mode it returns an in-app mock checkout URL.
router.post("/payments/initiate", requireAuth, async (req, res): Promise<void> => {
  const { bookingId } = req.body;
  if (!bookingId) { res.status(400).json({ error: "bookingId is required" }); return; }

  const [rawBooking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, Number(bookingId)));
  if (!rawBooking) { res.status(404).json({ error: "Booking not found" }); return; }
  const booking = await expireBookingIfNeeded(db, rawBooking);
  if (!(await canAccessBooking(req, res, booking))) return;

  if (booking.status === "confirmed") {
    res.status(400).json({ error: "Booking is already confirmed" }); return;
  }
  if (booking.status === "expired") {
    res.status(409).json({ error: "Booking hold expired. Please create a new booking." }); return;
  }
  if (!["held", "payment_failed"].includes(booking.status)) {
    res.status(400).json({ error: `Cannot initiate payment for booking status: ${booking.status}` }); return;
  }

  const conflict = await hasAvailabilityConflict(db, {
    propertyId: booking.propertyId,
    roomId: booking.roomId,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    excludeBookingId: booking.id,
  });
  if (conflict) {
    const nextStatus = booking.status === "held" ? "expired" : "cancelled";
    assertBookingTransition(booking.status, nextStatus);
    await db.update(bookingsTable).set({ status: nextStatus, paymentStatus: "cancelled" }).where(eq(bookingsTable.id, booking.id));
    res.status(409).json({ error: "This property is no longer available for the selected dates." });
    return;
  }

  const settings = await getPaymentSettings();
  const serviceFee = parseFloat(settings.service_fee ?? "0");
  const currency = settings.currency ?? "OMR";
  const testMode = settings.test_mode !== "false";
  const baseAmount = booking.totalAmount > 0 ? booking.totalAmount : booking.totalPrice;
  const totalAmount = Number((baseAmount + serviceFee).toFixed(3));
  assertBookingTransition(booking.status, "pending_payment");

  // Save service fee on the booking
  await db.update(bookingsTable)
    .set({
      serviceFee,
      totalAmount,
      totalPrice: totalAmount,
      currency,
      status: "pending_payment",
      paymentStatus: "pending",
      holdExpiresAt: getHoldExpiresAt(),
      pricingBreakdown: {
        ...(booking.pricingBreakdown ?? {}),
        serviceFee,
        totalAmount,
        currency,
      },
    })
    .where(eq(bookingsTable.id, booking.id));

  // Create a payment record in "pending" state
  const [payment] = await db.insert(paymentsTable).values({
    bookingId: booking.id,
    amount: totalAmount,
    currency,
    method: "online",
    status: "pending",
  }).returning();

  // ══════════════════════════════════════════════════════════════════════════
  // THAWANI INTEGRATION POINT
  // ══════════════════════════════════════════════════════════════════════════
  // When test_mode is false and a real API key is configured, replace the
  // mock block below with a call to the Thawani checkout API:
  //
  // const THAWANI_BASE = testMode
  //   ? "https://uatcheckout.thawani.om/api/v1"
  //   : "https://checkout.thawani.om/api/v1";
  //
  // const sessionRes = await fetch(`${THAWANI_BASE}/checkout/session`, {
  //   method: "POST",
  //   headers: {
  //     "Content-Type": "application/json",
  //     "thawani-api-key": settings.api_key ?? "",
  //   },
  //   body: JSON.stringify({
  //     client_reference_id: `booking-${booking.id}`,
  //     products: [{
  //       name: `Booking #${booking.id}`,
  //       quantity: 1,
  //       // Thawani uses baisa (1000 baisa = 1 OMR):
  //       unit_amount: Math.round(totalAmount * 1000),
  //     }],
  //     success_url: `${process.env.APP_URL}/api/payments/callback?status=success&bookingId=${booking.id}&paymentId=${payment.id}`,
  //     cancel_url:  `${process.env.APP_URL}/api/payments/callback?status=cancelled&bookingId=${booking.id}&paymentId=${payment.id}`,
  //     metadata: { bookingId: String(booking.id), paymentId: String(payment.id) },
  //   }),
  // });
  // const sessionData = await sessionRes.json();
  // const sessionId = sessionData.data?.session_id;
  // const checkoutUrl = `${THAWANI_BASE.replace("/api/v1", "")}/api/v1/checkout/session/${sessionId}?key=${settings.publishable_key}`;
  //
  // ── TAP PAYMENTS INTEGRATION POINT ────────────────────────────────────────
  // Replace with Tap Payments Charge API call using settings.api_key.
  // See: https://www.tap.company/docs
  //
  // ── PAYTABS INTEGRATION POINT ─────────────────────────────────────────────
  // Replace with PayTabs payment page API using settings.api_key + secret_key.
  // See: https://site.paytabs.com/en/developer-resources/
  // ══════════════════════════════════════════════════════════════════════════

  // MOCK MODE — generate a local demo session
  const sessionId = `mock_${payment.id}_${Date.now()}`;
  await db.update(bookingsTable)
    .set({ paymentSessionId: sessionId })
    .where(eq(bookingsTable.id, booking.id));

  const checkoutUrl = `/payment/mock-checkout?session=${sessionId}&bookingId=${booking.id}&paymentId=${payment.id}&amount=${totalAmount}&currency=${currency}`;

  req.log.info({ bookingId: booking.id, paymentId: payment.id, testMode }, "Payment session created");
  res.json({ paymentId: payment.id, sessionId, checkoutUrl });
});

// ─── POST /payments/mock-simulate ────────────────────────────────────────────
// Dev/test only: simulates payment gateway success or failure.
// In production this route should be disabled or protected.
router.post("/payments/mock-simulate", requireAuth, async (req, res): Promise<void> => {
  if (process.env["NODE_ENV"] === "production") {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const { bookingId, paymentId, status } = req.body;
  if (!bookingId || !paymentId || !status) {
    res.status(400).json({ error: "bookingId, paymentId, and status are required" }); return;
  }

  const allowed = ["success", "failed", "cancelled"];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${allowed.join(", ")}` }); return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, Number(bookingId)));
  if (!booking) { res.status(404).json({ error: "Booking not found" }); return; }
  if (!(await canAccessBooking(req, res, booking))) return;
  const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, Number(paymentId)));
  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
  if (payment.bookingId !== booking.id) {
    res.status(400).json({ error: "Payment does not belong to booking" }); return;
  }

  if (status === "success") {
    await db.update(paymentsTable).set({ status: "paid", paidAt: new Date(), transactionRef: booking.paymentSessionId ?? undefined }).where(eq(paymentsTable.id, payment.id));
    await db.update(bookingsTable).set({ status: "confirmed", paymentStatus: "paid" }).where(eq(bookingsTable.id, booking.id));
    await createPendingRewardForPaidBooking(booking.id);
    sendBookingConfirmation(booking.id);
    res.json({ success: true, redirectUrl: `/payment/success?bookingId=${booking.id}` });
  } else if (status === "failed") {
    await db.update(paymentsTable).set({ status: "failed" }).where(eq(paymentsTable.id, payment.id));
    await db.update(bookingsTable).set({ status: "payment_failed", paymentStatus: "failed" }).where(eq(bookingsTable.id, booking.id));
    res.json({ success: true, redirectUrl: `/payment/failed?bookingId=${booking.id}` });
  } else {
    // cancelled — keep booking in pending_payment, mark payment cancelled
    await db.update(paymentsTable).set({ status: "cancelled" }).where(eq(paymentsTable.id, payment.id));
    res.json({ success: true, redirectUrl: `/payment/${booking.id}` });
  }
});

// ─── GET /payments/callback ───────────────────────────────────────────────────
// Real gateway redirect URL (e.g. Thawani success_url / cancel_url).
// The gateway appends query params; we verify server-side then redirect.
router.get("/payments/callback", async (req, res): Promise<void> => {
  const { status, bookingId, paymentId } = req.query as Record<string, string>;

  if (!bookingId || !paymentId) {
    res.redirect("/"); return;
  }

  const bId = Number(bookingId);
  const pId = Number(paymentId);

  // ══════════════════════════════════════════════════════════════════════════
  // THAWANI VERIFICATION POINT
  // Before trusting the redirect, verify the session with Thawani's API:
  //
  // const sessionId = req.query.session_id as string;
  // const verifyRes = await fetch(
  //   `${THAWANI_BASE}/checkout/session/${sessionId}`,
  //   { headers: { "thawani-api-key": settings.api_key } }
  // );
  // const verifyData = await verifyRes.json();
  // const paymentSuccess = verifyData.data?.payment_status === "paid";
  // ══════════════════════════════════════════════════════════════════════════

  if (status === "success" && process.env["NODE_ENV"] !== "production") {
    await db.update(paymentsTable).set({ status: "paid", paidAt: new Date() }).where(eq(paymentsTable.id, pId));
    await db.update(bookingsTable).set({ status: "confirmed", paymentStatus: "paid" }).where(eq(bookingsTable.id, bId));
    await createPendingRewardForPaidBooking(bId);
    sendBookingConfirmation(bId);
    res.redirect(`/payment/success?bookingId=${bId}`);
  } else if (status === "success") {
    req.log.warn({ bookingId: bId, paymentId: pId }, "Payment callback success ignored until provider verification is implemented");
    res.redirect(`/payment/${bId}`);
  } else if (status === "cancelled") {
    await db.update(paymentsTable).set({ status: "cancelled" }).where(eq(paymentsTable.id, pId));
    res.redirect(`/payment/${bId}`);
  } else {
    await db.update(paymentsTable).set({ status: "failed" }).where(eq(paymentsTable.id, pId));
    await db.update(bookingsTable).set({ status: "payment_failed", paymentStatus: "failed" }).where(eq(bookingsTable.id, bId));
    res.redirect(`/payment/failed?bookingId=${bId}`);
  }
});

// ─── POST /payments/webhook ───────────────────────────────────────────────────
// Server-to-server webhook from payment gateway.
// Thawani posts a signed payload; verify HMAC before trusting.
router.post("/payments/webhook", async (req, res): Promise<void> => {
  // ══════════════════════════════════════════════════════════════════════════
  // THAWANI WEBHOOK VERIFICATION POINT
  // 1. Compute HMAC-SHA256 of raw body using settings.secret_key
  // 2. Compare with X-Thawani-Signature header
  // 3. If mismatch, return 401 Unauthorized
  //
  // const signature = req.headers["x-thawani-signature"] as string;
  // const settings = await getPaymentSettings();
  // const expected = crypto.createHmac("sha256", settings.secret_key ?? "")
  //   .update(JSON.stringify(req.body)).digest("hex");
  // if (signature !== expected) { res.status(401).json({ error: "Invalid signature" }); return; }
  //
  // Then extract booking metadata from req.body and update DB accordingly.
  // ══════════════════════════════════════════════════════════════════════════

  const settings = await getPaymentSettings();
  const provider = createPaymentProvider(settings);
  const signature = req.headers["x-payment-signature"]
    ?? req.headers["x-thawani-signature"]
    ?? req.headers["x-webhook-signature"];

  let event: VerifiedWebhookEvent;
  try {
    event = await provider.verifyWebhook({
      rawBody: req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {})),
      payload: req.body,
      headers: req.headers as Record<string, string | string[] | undefined>,
      settings,
    });
  } catch (error) {
    req.log.warn({ error }, "Payment webhook verification failed");
    res.status(401).json({ error: "Invalid webhook signature or payload" });
    return;
  }

  const [insertedEvent] = await db
    .insert(paymentWebhookEventsTable)
    .values({
      provider: event.provider,
      eventId: event.eventId,
      eventType: event.eventType,
      rawPayload: event.rawPayload,
      signature: Array.isArray(signature) ? signature[0] : signature,
      verified: true,
      processed: false,
    })
    .onConflictDoNothing()
    .returning();

  if (!insertedEvent) {
    req.log.info({ provider: event.provider, eventId: event.eventId }, "Duplicate payment webhook ignored");
    res.json({ received: true, duplicate: true });
    return;
  }

  try {
    await applyVerifiedPaymentEvent(event);
    await db.update(paymentWebhookEventsTable).set({
      processed: true,
      processedAt: new Date(),
      processingError: null,
    }).where(eq(paymentWebhookEventsTable.id, insertedEvent.id));

    if (event.eventType === "payment.paid") {
      await createPendingRewardForPaidBooking(event.bookingId);
      sendBookingConfirmation(event.bookingId);
    }

    res.json({ received: true, processed: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed";
    req.log.error({ error, eventId: event.eventId }, "Payment webhook processing failed");
    await db.update(paymentWebhookEventsTable).set({
      processed: false,
      processingError: message,
    }).where(eq(paymentWebhookEventsTable.id, insertedEvent.id));
    res.status(422).json({ error: message });
  }
});

export default router;
