import { Router, type IRouter } from "express";
import { db, siteSettingsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/site-settings", async (_req, res): Promise<void> => {
  const rows = await db.select().from(siteSettingsTable);
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  res.json(map);
});

router.put("/site-settings/:key", async (req, res): Promise<void> => {
  const { key } = req.params;
  const { value } = req.body;
  if (value === undefined || value === null) { res.status(400).json({ error: "value is required" }); return; }
  const [upserted] = await db
    .insert(siteSettingsTable)
    .values({ key, value: String(value) })
    .onConflictDoUpdate({ target: siteSettingsTable.key, set: { value: String(value) } })
    .returning();
  res.json(upserted);
});

router.patch("/site-settings", async (req, res): Promise<void> => {
  if (!req.session?.userId || req.session?.role !== "super_admin") {
    res.status(403).json({ error: "Forbidden: super_admin only" }); return;
  }
  const body = req.body as Record<string, unknown>;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({ error: "Body must be an object of key-value pairs" }); return;
  }
  const entries = Object.entries(body).filter(([, v]) => typeof v === "string") as [string, string][];
  if (entries.length === 0) { res.status(400).json({ error: "No valid string key-value pairs provided" }); return; }
  for (const [key, value] of entries) {
    await db
      .insert(siteSettingsTable)
      .values({ key, value })
      .onConflictDoUpdate({ target: siteSettingsTable.key, set: { value } });
  }
  res.json({ saved: entries.length });
});

export default router;
