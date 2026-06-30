/**
 * OTP helper — three operating modes:
 *
 *  1. DEMO      Phone +96890000000 → no Twilio call; accepts "123456" only.
 *  2. TWILIO    All three env vars set → Twilio Verify API (WhatsApp or SMS).
 *  3. DEV       No Twilio env vars → local random OTP stored in DB, shown on screen.
 */

import { logger } from "./logger";

export const DEMO_OTP = "123456";

// All phones in this set skip Twilio and accept DEMO_OTP
export const DEMO_PHONES = new Set([
  "+96890000000", // Demo Customer (auto-created on first use)
  "+96890000001", // Super Admin   — Diwan Admin
  "+96891111111", // Owner 1       — Mohammed Al Balushi
  "+96892222222", // Owner 2       — Fatima Al Rashdi
  "+96893333333", // Customer 1    — Ahmed Al Siyabi
  "+96894444444", // Customer 2    — Layla Al Harthi
]);

// Keep single-phone export for backwards compat
export const DEMO_PHONE = "+96890000000";

// ─── Utilities ────────────────────────────────────────────────────────────────

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function normalizePhone(raw: string): string {
  const stripped = raw.replace(/[\s()\-]/g, "");
  return stripped.startsWith("+") ? stripped : `+${stripped}`;
}

export function isDemoPhone(phone: string): boolean {
  return DEMO_PHONES.has(phone);
}

function getTwilioCreds() {
  return {
    accountSid: process.env["TWILIO_ACCOUNT_SID"],
    authToken:  process.env["TWILIO_AUTH_TOKEN"],
    serviceSid: process.env["TWILIO_VERIFY_SERVICE_SID"],
  };
}

export function isTwilioConfigured(): boolean {
  const { accountSid, authToken, serviceSid } = getTwilioCreds();
  return !!(accountSid && authToken && serviceSid);
}

function basicAuth(accountSid: string, authToken: string): string {
  return `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`;
}

// ─── Send OTP ─────────────────────────────────────────────────────────────────

/**
 * Sends an OTP via Twilio Verify (WhatsApp or SMS).
 * No-op for demo phone. No-op in dev mode (local OTP shown on screen instead).
 * Throws if the Twilio API call fails.
 */
export async function sendOtpVerify(
  phone: string,
  channel: "whatsapp" | "sms",
): Promise<void> {
  if (isDemoPhone(phone)) {
    logger.info({ phone }, "[OTP] Demo phone — send skipped");
    return;
  }

  const { accountSid, authToken, serviceSid } = getTwilioCreds();

  if (!accountSid || !authToken || !serviceSid) {
    logger.info({ phone, channel }, "[OTP] Twilio not configured — send stubbed (dev mode)");
    return;
  }

  const res = await fetch(
    `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`,
    {
      method: "POST",
      headers: {
        Authorization: basicAuth(accountSid, authToken),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: phone, Channel: channel }).toString(),
    },
  );

  if (!res.ok) {
    const body = await res.text();
    logger.error({ phone, channel, status: res.status, body }, "Twilio Verify send failed");
    throw new Error("Failed to send verification code. Please try again.");
  }

  logger.info({ phone, channel }, "Twilio Verify OTP sent");
}

// ─── Check OTP (Twilio + Demo) ────────────────────────────────────────────────

/**
 * Checks an OTP via Twilio Verify or demo bypass.
 * NOT called in dev mode — auth.ts handles dev-mode checking directly.
 * Returns true if approved.
 */
export async function checkOtpTwilio(phone: string, code: string): Promise<boolean> {
  // Demo bypass — all seeded phones accept DEMO_OTP
  if (isDemoPhone(phone)) return code === DEMO_OTP;

  const { accountSid, authToken, serviceSid } = getTwilioCreds();
  if (!accountSid || !authToken || !serviceSid) {
    // Should not reach here — auth.ts guards this path
    return false;
  }

  const res = await fetch(
    `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationChecks`,
    {
      method: "POST",
      headers: {
        Authorization: basicAuth(accountSid, authToken),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: phone, Code: code }).toString(),
    },
  );

  if (!res.ok) {
    const body = await res.text();
    logger.error({ phone, status: res.status, body }, "Twilio VerificationCheck failed");
    return false;
  }

  const data = (await res.json()) as { status: string };
  return data.status === "approved";
}
