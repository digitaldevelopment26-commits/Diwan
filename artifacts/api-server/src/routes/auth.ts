import { Router, type IRouter } from "express";
import rateLimit from "express-rate-limit";
import { eq } from "drizzle-orm";
import { db, usersTable, otpSessionsTable } from "@workspace/db";
import {
  generateOtp,
  normalizePhone,
  isDemoPhone,
  isTwilioConfigured,
  sendOtpVerify,
  checkOtpTwilio,
  DEMO_OTP,
} from "../lib/otp";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const IS_DEV = process.env["NODE_ENV"] !== "production";
const ALLOW_DEMO_AUTH = IS_DEV || process.env["ENABLE_DEMO_AUTH"] === "true";
const REGISTRATION_ROLES = new Set(["customer", "owner"]);

// ── Rate limiters ─────────────────────────────────────────────────────────────

const sendOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many OTP requests. Please wait 15 minutes before trying again." },
  skip: () => IS_DEV, // skip rate limiting in dev mode
});

const verifyOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many verification attempts. Please wait 15 minutes before trying again." },
  skip: () => IS_DEV,
});

// ── POST /api/auth/send-otp ───────────────────────────────────────────────────
//
// Body: { phone, channel?, name?, role? }
//   channel: "whatsapp" (default) | "sms"
//   name + role: present only on registration
//
// Three modes:
//   DEMO   → store session, no Twilio call, return devOtp hint in dev
//   TWILIO → call Twilio Verify, store session (otpCode = null)
//   DEV    → generate local OTP, store in session, return devOtp

router.post("/auth/send-otp", sendOtpLimiter, async (req, res): Promise<void> => {
  const { phone: rawPhone, channel: rawChannel, name, role } = req.body as {
    phone?: string;
    channel?: string;
    name?: string;
    role?: string;
  };

  if (!rawPhone) {
    res.status(400).json({ error: "Phone number is required" });
    return;
  }

  const phone   = normalizePhone(rawPhone);
  const channel = rawChannel === "sms" ? "sms" : "whatsapp";

  // If registering: make sure phone isn't already taken
  if (name) {
    const [existing] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.phone, phone));

    if (existing) {
      res.status(409).json({ error: "Phone number already registered. Please sign in instead." });
      return;
    }
  }

  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

  // Clear any previous OTP session for this phone
  await db.delete(otpSessionsTable).where(eq(otpSessionsTable.phone, phone));

  const requestedRole = REGISTRATION_ROLES.has(role ?? "") ? role : "customer";

  if (ALLOW_DEMO_AUTH && isDemoPhone(phone)) {
    // ── DEMO MODE ──────────────────────────────────────────────────────────
    await db.insert(otpSessionsTable).values({
      phone,
      otpCode: null,
      name: name ?? null,
      role: requestedRole,
      expiresAt,
    });

    res.json({
      success: true,
      channel,
      ...(IS_DEV ? { devOtp: DEMO_OTP } : {}),
    });
    return;
  }

  if (isTwilioConfigured()) {
    // ── TWILIO VERIFY MODE ─────────────────────────────────────────────────
    await db.insert(otpSessionsTable).values({
      phone,
      otpCode: null,    // Twilio manages the code
      name: name ?? null,
      role: requestedRole,
      expiresAt,
    });

    try {
      await sendOtpVerify(phone, channel);
    } catch (err) {
      logger.error({ err, phone, channel }, "Twilio Verify send failed");
      res.status(502).json({ error: "Failed to send verification code. Please try again." });
      return;
    }

    res.json({ success: true, channel });
    return;
  }

  // ── DEV MODE (no Twilio) ─────────────────────────────────────────────────
  const code = generateOtp();

  await db.insert(otpSessionsTable).values({
    phone,
    otpCode: code,
    name: name ?? null,
    role: requestedRole,
    expiresAt,
  });

  logger.info({ phone }, `[OTP] Dev mode — code: ${code}`);

  res.json({ success: true, channel, ...(IS_DEV ? { devOtp: code } : {}) });
});

// ── POST /api/auth/verify-otp ─────────────────────────────────────────────────
//
// Body: { phone, otp }
// On success: creates session, returns user object.
// Three verify paths: demo, Twilio, dev (local code).

router.post("/auth/verify-otp", verifyOtpLimiter, async (req, res): Promise<void> => {
  const { phone: rawPhone, otp } = req.body as { phone?: string; otp?: string };

  if (!rawPhone || !otp) {
    res.status(400).json({ error: "Phone and OTP are required" });
    return;
  }

  const phone      = normalizePhone(rawPhone);
  const trimmedOtp = otp.trim();

  // Fetch session (needed for name/role in registration, and code in dev mode)
  const [session] = await db
    .select()
    .from(otpSessionsTable)
    .where(eq(otpSessionsTable.phone, phone))
    .orderBy(otpSessionsTable.createdAt)
    .limit(1);

  // ── Verify OTP based on active mode ───────────────────────────────────────

  if (ALLOW_DEMO_AUTH && isDemoPhone(phone)) {
    // Demo: hardcoded code only
    if (trimmedOtp !== DEMO_OTP) {
      res.status(400).json({ error: "Invalid verification code." });
      return;
    }
  } else if (isTwilioConfigured()) {
    // Twilio Verify
    let approved: boolean;
    try {
      approved = await checkOtpTwilio(phone, trimmedOtp);
    } catch (err) {
      logger.error({ err, phone }, "Twilio VerificationCheck threw");
      res.status(500).json({ error: "Verification failed. Please try again." });
      return;
    }
    if (!approved) {
      res.status(400).json({ error: "Invalid verification code." });
      return;
    }
  } else {
    // Dev mode: check against locally stored code + expiry
    const now = new Date();
    if (!session || now > session.expiresAt) {
      res.status(400).json({ error: "OTP expired or not found. Please request a new code." });
      return;
    }
    if (session.otpCode !== trimmedOtp) {
      res.status(400).json({ error: "Invalid verification code." });
      return;
    }
  }

  // Clean up session
  await db.delete(otpSessionsTable).where(eq(otpSessionsTable.phone, phone));

  // ── Find or create user ───────────────────────────────────────────────────

  const [existingUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.phone, phone));

  let user: typeof existingUser;

  if (existingUser) {
    if (existingUser.status === "inactive") {
      res.status(403).json({ error: "Your account has been deactivated. Please contact support." });
      return;
    }
    user = existingUser;
  } else if (ALLOW_DEMO_AUTH && isDemoPhone(phone)) {
    // Auto-create demo user if first time
    const demoName = session?.name ?? "Demo User";
    const demoRole = session?.role && REGISTRATION_ROLES.has(session.role) ? session.role : "customer";
    const [created] = await db.insert(usersTable).values({
      name: demoName,
      email: null,
      phone,
      role: demoRole,
      status: "active",
    }).returning();
    user = created;
  } else if (session?.name) {
    // Registration: create new user from session data
    const userRole = REGISTRATION_ROLES.has(session.role) ? session.role : "customer";
    const [created] = await db.insert(usersTable).values({
      name: session.name,
      email: null,
      phone,
      role: userRole,
      status: "active",
    }).returning();
    user = created;
  } else {
    res.status(404).json({ error: "Phone not registered. Please create an account first." });
    return;
  }

  req.session.userId   = user.id;
  req.session.role     = user.role;
  req.session.userName = user.name;

  res.json({
    id:       user.id,
    name:     user.name,
    email:    user.email ?? null,
    phone:    user.phone,
    role:     user.role,
    status:   user.status,
    avatarUrl: user.avatarUrl ?? null,
  });
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────

router.post("/auth/logout", (req, res): void => {
  req.session.destroy(() => { res.json({ success: true }); });
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────

router.get("/auth/me", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db
    .select({
      id:       usersTable.id,
      name:     usersTable.name,
      email:    usersTable.email,
      phone:    usersTable.phone,
      role:     usersTable.role,
      status:   usersTable.status,
      avatarUrl: usersTable.avatarUrl,
    })
    .from(usersTable)
    .where(eq(usersTable.id, req.session.userId));

  if (!user) {
    req.session.destroy(() => {});
    res.status(401).json({ error: "User not found" });
    return;
  }

  res.json(user);
});

export default router;
