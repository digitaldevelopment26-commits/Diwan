import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, paymentSettingsTable } from "@workspace/db";

const router: IRouter = Router();

// ─── GET /payment-settings ────────────────────────────────────────────────────
// Returns all payment settings as a flat key→value map.
// The secret_key is redacted in the response for security.
router.get("/payment-settings", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const rows = await db.select().from(paymentSettingsTable);
  const map: Record<string, string> = {};
  for (const row of rows) {
    // Never expose the secret key to the frontend
    map[row.key] = row.key === "secret_key" ? "••••••••" : row.value;
  }
  res.json(map);
});

// ─── PATCH /payment-settings ──────────────────────────────────────────────────
// Batch-upsert payment settings. Accepts { key: value, ... }.
// If value is "••••••••" (the redacted placeholder) the key is skipped.
router.patch("/payment-settings", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const updates = req.body as Record<string, string>;
  if (!updates || typeof updates !== "object") {
    res.status(400).json({ error: "Request body must be a key-value object" }); return;
  }

  const ALLOWED_KEYS = new Set([
    "gateway", "api_key", "secret_key", "publishable_key", "webhook_secret",
    "test_mode", "currency", "commission_pct", "service_fee",
  ]);

  for (const [key, value] of Object.entries(updates)) {
    if (!ALLOWED_KEYS.has(key)) continue;
    if (typeof value !== "string") continue;
    // Skip redacted placeholder (secret_key not changed)
    if (value === "••••••••") continue;

    await db
      .insert(paymentSettingsTable)
      .values({ key, value })
      .onConflictDoUpdate({ target: paymentSettingsTable.key, set: { value } });
  }

  // Return updated settings (with secret_key redacted)
  const rows = await db.select().from(paymentSettingsTable);
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.key === "secret_key" ? "••••••••" : row.value;
  }
  res.json(map);
});

export default router;
