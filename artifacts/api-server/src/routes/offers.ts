import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, offersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/offers", async (req, res): Promise<void> => {
  const { active } = req.query;
  let rows = await db.select().from(offersTable).orderBy(offersTable.createdAt);
  if (active === "true") rows = rows.filter(r => r.active);
  res.json(rows);
});

router.post("/offers", async (req, res): Promise<void> => {
  const { title, titleAr, description, descriptionAr, discountPercent, code, validFrom, validTo, active } = req.body;
  if (!title) { res.status(400).json({ error: "title is required" }); return; }
  const [created] = await db.insert(offersTable).values({
    title,
    titleAr: titleAr ?? "",
    description: description ?? "",
    descriptionAr: descriptionAr ?? "",
    discountPercent: discountPercent ?? 0,
    code: code ?? "",
    validFrom: validFrom ?? "",
    validTo: validTo ?? "",
    active: active !== false,
  }).returning();
  res.status(201).json(created);
});

router.patch("/offers/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  const fields: Partial<typeof offersTable.$inferInsert> = {};
  const allowed = ["title","titleAr","description","descriptionAr","discountPercent","code","validFrom","validTo","active"] as const;
  for (const k of allowed) {
    if (req.body[k] !== undefined) (fields as Record<string, unknown>)[k] = req.body[k];
  }
  const [updated] = await db.update(offersTable).set(fields).where(eq(offersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "not found" }); return; }
  res.json(updated);
});

router.delete("/offers/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  await db.delete(offersTable).where(eq(offersTable.id, id));
  res.status(204).send();
});

export default router;
