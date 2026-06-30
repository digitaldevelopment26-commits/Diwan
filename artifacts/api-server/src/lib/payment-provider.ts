import crypto from "node:crypto";

export type VerifiedPaymentEventType =
  | "payment.paid"
  | "payment.failed"
  | "payment.cancelled"
  | "payment.refunded"
  | "payment.partially_refunded";

export interface VerifiedWebhookEvent {
  provider: string;
  eventId: string;
  eventType: VerifiedPaymentEventType;
  bookingId: number;
  paymentId: number;
  transactionRef?: string;
  rawPayload: Record<string, unknown>;
}

export interface VerifyWebhookInput {
  rawBody: Buffer;
  payload: unknown;
  headers: Record<string, string | string[] | undefined>;
  settings: Record<string, string>;
}

export interface PaymentProvider {
  verifyWebhook(input: VerifyWebhookInput): Promise<VerifiedWebhookEvent>;
}

function getHeader(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const value = headers[name.toLowerCase()] ?? headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function assertObject(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Webhook payload must be an object");
  }
  return payload as Record<string, unknown>;
}

function numberFromPayload(payload: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const value = payload[key];
    const parsed = typeof value === "number" ? value : Number(value);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  throw new Error(`Webhook payload is missing numeric field: ${keys.join(" or ")}`);
}

function stringFromPayload(payload: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  throw new Error(`Webhook payload is missing string field: ${keys.join(" or ")}`);
}

function normalizeEventType(raw: string): VerifiedPaymentEventType {
  const normalized = raw.toLowerCase();
  if (["payment.paid", "paid", "success", "payment_success"].includes(normalized)) return "payment.paid";
  if (["payment.failed", "failed", "payment_failed"].includes(normalized)) return "payment.failed";
  if (["payment.cancelled", "cancelled", "canceled", "payment_cancelled"].includes(normalized)) return "payment.cancelled";
  if (["payment.refunded", "refunded", "refund"].includes(normalized)) return "payment.refunded";
  if (["payment.partially_refunded", "partially_refunded", "partial_refund"].includes(normalized)) return "payment.partially_refunded";
  throw new Error(`Unsupported payment webhook event type: ${raw}`);
}

export class HmacPaymentProvider implements PaymentProvider {
  constructor(private readonly provider: string) {}

  async verifyWebhook(input: VerifyWebhookInput): Promise<VerifiedWebhookEvent> {
    const secret = input.settings.webhook_secret ?? process.env["PAYMENT_WEBHOOK_SECRET"];
    if (!secret) {
      throw new Error("PAYMENT_WEBHOOK_SECRET or payment setting webhook_secret is required");
    }

    const signature = getHeader(input.headers, "x-payment-signature")
      ?? getHeader(input.headers, "x-thawani-signature")
      ?? getHeader(input.headers, "x-webhook-signature");
    if (!signature) {
      throw new Error("Missing webhook signature");
    }

    const timestampHeader = getHeader(input.headers, "x-payment-timestamp")
      ?? getHeader(input.headers, "x-webhook-timestamp");
    if (timestampHeader) {
      const timestampMs = Number(timestampHeader);
      const normalizedTimestamp = timestampMs > 9_999_999_999 ? timestampMs : timestampMs * 1000;
      const toleranceMs = Number(process.env["PAYMENT_WEBHOOK_TOLERANCE_SECONDS"] ?? "300") * 1000;
      if (!Number.isFinite(normalizedTimestamp) || Math.abs(Date.now() - normalizedTimestamp) > toleranceMs) {
        throw new Error("Webhook timestamp is outside tolerance");
      }
    }

    const signedPayload = timestampHeader
      ? `${timestampHeader}.${input.rawBody.toString("utf8")}`
      : input.rawBody.toString("utf8");
    const expected = crypto.createHmac("sha256", secret).update(signedPayload).digest("hex");
    const expectedWithPrefix = `sha256=${expected}`;
    if (!safeEqual(signature, expected) && !safeEqual(signature, expectedWithPrefix)) {
      throw new Error("Invalid webhook signature");
    }

    const payload = assertObject(input.payload);
    const eventId = stringFromPayload(payload, ["eventId", "event_id", "id"]);
    const eventType = normalizeEventType(stringFromPayload(payload, ["eventType", "event_type", "type", "status"]));
    const bookingId = numberFromPayload(payload, ["bookingId", "booking_id"]);
    const paymentId = numberFromPayload(payload, ["paymentId", "payment_id"]);
    const transactionRefValue = payload.transactionRef ?? payload.transaction_ref ?? payload.reference;

    return {
      provider: this.provider,
      eventId,
      eventType,
      bookingId,
      paymentId,
      transactionRef: typeof transactionRefValue === "string" ? transactionRefValue : undefined,
      rawPayload: payload,
    };
  }
}

export function createPaymentProvider(settings: Record<string, string>): PaymentProvider {
  return new HmacPaymentProvider(settings.gateway ?? process.env["PAYMENT_PROVIDER"] ?? "generic_hmac");
}
