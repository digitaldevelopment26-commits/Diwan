/**
 * Booking confirmation notifications — email (Resend) + WhatsApp (Twilio).
 *
 * Both channels are STUBBED until credentials are added as environment variables:
 *   Email  → RESEND_API_KEY  (+ optional RESEND_FROM_EMAIL)
 *   WhatsApp → TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM
 *
 * Without those vars the function logs the notification payload to console
 * and returns gracefully — no errors, no blocking of the payment flow.
 *
 * Called fire-and-forget from payments.ts on every booking confirmation.
 */

import { eq } from "drizzle-orm";
import { db, bookingsTable, propertiesTable } from "@workspace/db";
import { logger } from "./lib/logger";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NotificationData {
  bookingId: number;
  guestName: string;
  guestEmail: string;
  guestPhone?: string | null;
  propertyName: string;
  propertyAddress: string;
  propertyCity: string;
  propertyLatitude?: number | null;
  propertyLongitude?: number | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  nights: number;
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Sends a booking confirmation email and WhatsApp message.
 * Fire-and-forget — never throws; errors are logged internally.
 */
export function sendBookingConfirmation(bookingId: number): void {
  _send(bookingId).catch((err) => {
    logger.error({ err, bookingId }, "Failed to send booking confirmation notifications");
  });
}

// ─── Internal orchestrator ────────────────────────────────────────────────────

async function _send(bookingId: number): Promise<void> {
  const data = await _fetchData(bookingId);
  if (!data) {
    logger.warn({ bookingId }, "Notification skipped — booking or property not found");
    return;
  }

  await Promise.allSettled([
    _sendEmail(data),
    _sendWhatsApp(data),
  ]);
}

async function _fetchData(bookingId: number): Promise<NotificationData | null> {
  const [row] = await db
    .select({
      id: bookingsTable.id,
      guestName: bookingsTable.guestName,
      guestEmail: bookingsTable.guestEmail,
      guestPhone: bookingsTable.guestPhone,
      checkIn: bookingsTable.checkIn,
      checkOut: bookingsTable.checkOut,
      guests: bookingsTable.guests,
      totalPrice: bookingsTable.totalPrice,
      propertyName: propertiesTable.name,
      propertyAddress: propertiesTable.address,
      propertyCity: propertiesTable.city,
      propertyLatitude: propertiesTable.latitude,
      propertyLongitude: propertiesTable.longitude,
    })
    .from(bookingsTable)
    .leftJoin(propertiesTable, eq(bookingsTable.propertyId, propertiesTable.id))
    .where(eq(bookingsTable.id, bookingId));

  if (!row) return null;

  const nights = Math.max(
    1,
    Math.ceil(
      (new Date(row.checkOut).getTime() - new Date(row.checkIn).getTime()) / 86_400_000
    )
  );

  return {
    bookingId: row.id,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    guestPhone: row.guestPhone,
    propertyName: row.propertyName ?? "Property",
    propertyAddress: row.propertyAddress ?? "",
    propertyCity: row.propertyCity ?? "",
    propertyLatitude: row.propertyLatitude,
    propertyLongitude: row.propertyLongitude,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    guests: row.guests,
    totalPrice: Number(row.totalPrice),
    nights,
  };
}

// ─── Email (Resend) ───────────────────────────────────────────────────────────

async function _sendEmail(d: NotificationData): Promise<void> {
  const apiKey = process.env["RESEND_API_KEY"];

  if (!apiKey) {
    logger.info(
      { bookingId: d.bookingId, to: d.guestEmail },
      "[Notifications] RESEND_API_KEY not set — email stub (not sent)"
    );
    return;
  }

  const from = process.env["RESEND_FROM_EMAIL"] ?? "Diwan Stays <bookings@diwanstays.om>";
  const subject = `Booking Confirmed — Diwan Stays #${d.bookingId}`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [d.guestEmail],
      subject,
      html: _buildEmailHtml(d),
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    logger.error({ bookingId: d.bookingId, status: res.status, body }, "Resend email failed");
  } else {
    logger.info({ bookingId: d.bookingId, to: d.guestEmail }, "Booking confirmation email sent");
  }
}

function _fmt(date: string): string {
  return new Date(date).toLocaleDateString("en-OM", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

function _fmtPrice(amount: number): string {
  return `OMR ${amount.toFixed(3)}`;
}

function _mapsUrl(d: NotificationData): string {
  if (d.propertyLatitude && d.propertyLongitude) {
    return `https://maps.google.com/?q=${d.propertyLatitude},${d.propertyLongitude}`;
  }
  return `https://maps.google.com/?q=${encodeURIComponent(`${d.propertyAddress}, ${d.propertyCity}, Oman`)}`;
}

function _buildEmailHtml(d: NotificationData): string {
  const mapUrl = _mapsUrl(d);
  const bookingUrl = `https://diwanstays.om/bookings/${d.bookingId}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Booking Confirmed — Diwan Stays</title>
</head>
<body style="margin:0;padding:0;background:#F4E7D0;font-family:'Helvetica Neue',Arial,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="background:#F4E7D0;padding:40px 16px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

      <!-- Header -->
      <tr>
        <td style="background:linear-gradient(135deg,#0B3D35 0%,#062E28 100%);border-radius:16px 16px 0 0;padding:36px 40px;text-align:center;">
          <p style="margin:0 0 4px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#C89B3C;font-weight:700;">DIWAN STAYS</p>
          <h1 style="margin:0;font-size:26px;font-weight:700;color:#FFF8EE;font-family:Georgia,serif;">Booking Confirmed</h1>
          <p style="margin:12px 0 0;color:rgba(255,248,238,0.7);font-size:14px;">Your reservation is all set. We look forward to hosting you.</p>
        </td>
      </tr>

      <!-- Checkmark band -->
      <tr>
        <td style="background:#C89B3C;padding:16px 40px;text-align:center;">
          <span style="color:#062E28;font-weight:700;font-size:14px;letter-spacing:0.5px;">
            ✓ &nbsp; Reservation #${d.bookingId} &nbsp;·&nbsp; Payment Received
          </span>
        </td>
      </tr>

      <!-- White card body -->
      <tr>
        <td style="background:#ffffff;padding:36px 40px;">

          <p style="margin:0 0 6px;font-size:13px;color:#7A5A35;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Dear ${d.guestName},</p>
          <p style="margin:0 0 28px;font-size:15px;color:#1F2A27;line-height:1.6;">
            Your stay at <strong>${d.propertyName}</strong> has been confirmed. Here are your booking details:
          </p>

          <!-- Property banner -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;border-radius:12px;overflow:hidden;border:1px solid #F4E7D0;">
            <tr>
              <td style="background:#0B3D35;padding:16px 20px;">
                <p style="margin:0;font-size:18px;font-weight:700;color:#FFF8EE;font-family:Georgia,serif;">${d.propertyName}</p>
                <p style="margin:4px 0 0;font-size:13px;color:#C89B3C;">📍 ${d.propertyCity}, Oman</p>
              </td>
            </tr>
          </table>

          <!-- Booking details grid -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
            <tr>
              <td width="50%" style="padding:0 8px 16px 0;vertical-align:top;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#7A5A35;text-transform:uppercase;letter-spacing:1px;">Check-In</p>
                <p style="margin:0;font-size:15px;font-weight:600;color:#1F2A27;">${_fmt(d.checkIn)}</p>
              </td>
              <td width="50%" style="padding:0 0 16px 8px;vertical-align:top;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#7A5A35;text-transform:uppercase;letter-spacing:1px;">Check-Out</p>
                <p style="margin:0;font-size:15px;font-weight:600;color:#1F2A27;">${_fmt(d.checkOut)}</p>
              </td>
            </tr>
            <tr>
              <td width="50%" style="padding:0 8px 0 0;vertical-align:top;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#7A5A35;text-transform:uppercase;letter-spacing:1px;">Duration</p>
                <p style="margin:0;font-size:15px;font-weight:600;color:#1F2A27;">${d.nights} ${d.nights === 1 ? "night" : "nights"}</p>
              </td>
              <td width="50%" style="padding:0 0 0 8px;vertical-align:top;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#7A5A35;text-transform:uppercase;letter-spacing:1px;">Guests</p>
                <p style="margin:0;font-size:15px;font-weight:600;color:#1F2A27;">${d.guests} ${d.guests === 1 ? "guest" : "guests"}</p>
              </td>
            </tr>
          </table>

          <!-- Price row -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;background:#FFF8EE;border-radius:10px;border:1px solid #F4E7D0;">
            <tr>
              <td style="padding:16px 20px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="font-size:13px;color:#7A5A35;">${_fmtPrice(d.totalPrice / d.nights)} × ${d.nights} ${d.nights === 1 ? "night" : "nights"}</td>
                    <td align="right" style="font-size:13px;color:#1F2A27;font-weight:600;">${_fmtPrice(d.totalPrice)}</td>
                  </tr>
                  <tr>
                    <td style="padding-top:10px;border-top:1px solid #F4E7D0;font-size:15px;font-weight:700;color:#1F2A27;">Total Paid</td>
                    <td align="right" style="padding-top:10px;border-top:1px solid #F4E7D0;font-size:16px;font-weight:700;color:#0B3D35;">${_fmtPrice(d.totalPrice)}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <!-- Location -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;border-radius:10px;border:1px solid #F4E7D0;overflow:hidden;">
            <tr>
              <td style="background:#F4E7D0;padding:14px 20px;">
                <p style="margin:0 0 2px;font-size:11px;font-weight:700;color:#7A5A35;text-transform:uppercase;letter-spacing:1px;">📍 Location</p>
                <p style="margin:0;font-size:14px;font-weight:600;color:#1F2A27;">${d.propertyAddress}</p>
                <p style="margin:2px 0 10px;font-size:13px;color:#7A5A35;">${d.propertyCity}, Oman</p>
                <a href="${mapUrl}" style="display:inline-block;background:#0B3D35;color:#FFF8EE;text-decoration:none;font-size:13px;font-weight:600;padding:8px 18px;border-radius:20px;">
                  Get Directions →
                </a>
              </td>
            </tr>
          </table>

          <!-- CTA -->
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center">
                <a href="${bookingUrl}" style="display:inline-block;background:linear-gradient(135deg,#0B3D35,#062E28);color:#FFF8EE;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:30px;letter-spacing:0.5px;">
                  View My Booking
                </a>
              </td>
            </tr>
          </table>

        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="background:#062E28;border-radius:0 0 16px 16px;padding:24px 40px;text-align:center;">
          <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#C89B3C;letter-spacing:2px;text-transform:uppercase;">DIWAN STAYS</p>
          <p style="margin:0;font-size:12px;color:rgba(255,248,238,0.45);">Authentic stays. Timeless memories. &nbsp;|&nbsp; Oman</p>
          <p style="margin:10px 0 0;font-size:11px;color:rgba(255,248,238,0.3);">
            This email was sent to ${d.guestEmail} because you booked via Diwan Stays.
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// ─── WhatsApp (Twilio) ────────────────────────────────────────────────────────

async function _sendWhatsApp(d: NotificationData): Promise<void> {
  if (!d.guestPhone) {
    logger.info({ bookingId: d.bookingId }, "[Notifications] WhatsApp skipped — no phone number");
    return;
  }

  const accountSid = process.env["TWILIO_ACCOUNT_SID"];
  const authToken = process.env["TWILIO_AUTH_TOKEN"];
  const fromNumber = process.env["TWILIO_WHATSAPP_FROM"]; // e.g. +14155238886

  if (!accountSid || !authToken || !fromNumber) {
    logger.info(
      { bookingId: d.bookingId, phone: d.guestPhone },
      "[Notifications] Twilio env vars not set — WhatsApp stub (not sent)"
    );
    return;
  }

  const mapUrl = _mapsUrl(d);
  const body = _buildWhatsAppMessage(d, mapUrl);

  // Normalise phone — strip leading zeros, ensure + prefix
  const to = d.guestPhone.startsWith("+") ? d.guestPhone : `+${d.guestPhone.replace(/^0+/, "")}`;

  const params = new URLSearchParams({
    From: `whatsapp:${fromNumber}`,
    To: `whatsapp:${to}`,
    Body: body,
  });

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    }
  );

  if (!res.ok) {
    const body2 = await res.text();
    logger.error({ bookingId: d.bookingId, status: res.status, body: body2 }, "Twilio WhatsApp failed");
  } else {
    logger.info({ bookingId: d.bookingId, to }, "Booking confirmation WhatsApp sent");
  }
}

function _buildWhatsAppMessage(d: NotificationData, mapUrl: string): string {
  return [
    `🏡 *Booking Confirmed — Diwan Stays*`,
    ``,
    `Hello *${d.guestName}*, your booking is confirmed!`,
    ``,
    `🏠 *${d.propertyName}*`,
    `📍 ${d.propertyAddress}, ${d.propertyCity}, Oman`,
    ``,
    `📅 *Check-in:*  ${_fmt(d.checkIn)}`,
    `📅 *Check-out:* ${_fmt(d.checkOut)}`,
    `🌙 *Duration:* ${d.nights} ${d.nights === 1 ? "night" : "nights"}`,
    `👥 *Guests:* ${d.guests}`,
    `💰 *Total paid:* ${_fmtPrice(d.totalPrice)}`,
    ``,
    `🗺️ Get directions: ${mapUrl}`,
    ``,
    `Thank you for choosing Diwan Stays! We wish you a wonderful stay. 🌿`,
  ].join("\n");
}
