import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, policiesTable, propertyPoliciesTable, propertiesTable } from "@workspace/db";

const router: IRouter = Router();

// ── Public: list all platform policies ────────────────────────────────────────

router.get("/policies", async (_req, res): Promise<void> => {
  const policies = await db
    .select()
    .from(policiesTable)
    .orderBy(asc(policiesTable.sortOrder));
  res.json(policies);
});

// ── Public: get effective policies for a specific property ────────────────────

router.get("/properties/:id/policies", async (req, res): Promise<void> => {
  const propertyId = Number(req.params["id"]);
  if (isNaN(propertyId)) { res.status(400).json({ error: "Invalid property id" }); return; }

  const policies = await db
    .select()
    .from(policiesTable)
    .orderBy(asc(policiesTable.sortOrder));

  const overrides = await db
    .select()
    .from(propertyPoliciesTable)
    .where(eq(propertyPoliciesTable.propertyId, propertyId));

  const overrideMap = new Map(overrides.map((o) => [o.policyId, o]));

  const effective = policies.map((p) => {
    const override = overrideMap.get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      category: p.category,
      titleEn: p.titleEn,
      titleAr: p.titleAr,
      isMandatory: p.isMandatory,
      isHostEditable: p.isHostEditable,
      sortOrder: p.sortOrder,
      effectiveDescriptionEn: override?.customDescriptionEn ?? p.descriptionEn,
      effectiveDescriptionAr: override?.customDescriptionAr ?? p.descriptionAr,
      platformDescriptionEn: p.descriptionEn,
      platformDescriptionAr: p.descriptionAr,
      isEnabled: p.isMandatory ? true : (override?.isEnabled ?? true),
      hasCustomOverride: !!override,
    };
  });

  res.json(effective);
});

// ── Owner: upsert policy overrides for their property ────────────────────────

router.patch("/properties/:id/policies", async (req, res): Promise<void> => {
  if (!req.session.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const propertyId = Number(req.params["id"]);
  if (isNaN(propertyId)) { res.status(400).json({ error: "Invalid property id" }); return; }

  const [property] = await db.select({ ownerId: propertiesTable.ownerId })
    .from(propertiesTable).where(eq(propertiesTable.id, propertyId));
  if (!property) { res.status(404).json({ error: "Property not found" }); return; }

  const isOwner = property.ownerId === req.session.userId;
  const isAdmin = req.session.role === "super_admin";
  if (!isOwner && !isAdmin) { res.status(403).json({ error: "Forbidden" }); return; }

  type OverrideItem = { policyId: number; customDescriptionEn?: string | null; customDescriptionAr?: string | null; isEnabled: boolean };
  const { overrides } = req.body as { overrides: OverrideItem[] };
  if (!Array.isArray(overrides)) { res.status(400).json({ error: "overrides must be an array" }); return; }

  const platformPolicies = await db.select({ id: policiesTable.id, isMandatory: policiesTable.isMandatory })
    .from(policiesTable);
  const mandatoryIds = new Set(platformPolicies.filter((p) => p.isMandatory).map((p) => p.id));

  for (const override of overrides) {
    const effectiveEnabled = mandatoryIds.has(override.policyId) ? true : override.isEnabled;
    await db.insert(propertyPoliciesTable).values({
      propertyId,
      policyId: override.policyId,
      customDescriptionEn: override.customDescriptionEn ?? null,
      customDescriptionAr: override.customDescriptionAr ?? null,
      isEnabled: effectiveEnabled,
    }).onConflictDoUpdate({
      target: [propertyPoliciesTable.propertyId, propertyPoliciesTable.policyId],
      set: {
        customDescriptionEn: override.customDescriptionEn ?? null,
        customDescriptionAr: override.customDescriptionAr ?? null,
        isEnabled: effectiveEnabled,
      },
    });
  }

  res.json({ success: true });
});

// ── Admin: list all policies ──────────────────────────────────────────────────

router.get("/admin/policies", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") { res.status(403).json({ error: "Forbidden" }); return; }
  const policies = await db.select().from(policiesTable).orderBy(asc(policiesTable.sortOrder));
  res.json(policies);
});

// ── Admin: create a policy ────────────────────────────────────────────────────

router.post("/admin/policies", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") { res.status(403).json({ error: "Forbidden" }); return; }

  const { slug, category, titleEn, titleAr, descriptionEn, descriptionAr, isMandatory, isHostEditable, sortOrder } = req.body as {
    slug: string; category: string; titleEn: string; titleAr: string;
    descriptionEn: string; descriptionAr: string;
    isMandatory?: boolean; isHostEditable?: boolean; sortOrder?: number;
  };

  if (!slug || !category || !titleEn || !titleAr || !descriptionEn || !descriptionAr) {
    res.status(400).json({ error: "slug, category, titleEn, titleAr, descriptionEn, descriptionAr are required" }); return;
  }
  const valid = ["checkin", "reservation", "cancellation"];
  if (!valid.includes(category)) { res.status(400).json({ error: "category must be checkin | reservation | cancellation" }); return; }

  const [created] = await db.insert(policiesTable).values({
    slug, category, titleEn, titleAr, descriptionEn, descriptionAr,
    isMandatory: isMandatory ?? false,
    isHostEditable: isHostEditable ?? true,
    sortOrder: sortOrder ?? 0,
  }).returning();

  res.status(201).json(created);
});

// ── Admin: update a policy ────────────────────────────────────────────────────

router.patch("/admin/policies/:id", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") { res.status(403).json({ error: "Forbidden" }); return; }

  const policyId = Number(req.params["id"]);
  if (isNaN(policyId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { slug, category, titleEn, titleAr, descriptionEn, descriptionAr, isMandatory, isHostEditable, sortOrder } = req.body as Partial<{
    slug: string; category: string; titleEn: string; titleAr: string;
    descriptionEn: string; descriptionAr: string;
    isMandatory: boolean; isHostEditable: boolean; sortOrder: number;
  }>;

  const updates: Record<string, unknown> = {};
  if (slug !== undefined) updates["slug"] = slug;
  if (category !== undefined) updates["category"] = category;
  if (titleEn !== undefined) updates["titleEn"] = titleEn;
  if (titleAr !== undefined) updates["titleAr"] = titleAr;
  if (descriptionEn !== undefined) updates["descriptionEn"] = descriptionEn;
  if (descriptionAr !== undefined) updates["descriptionAr"] = descriptionAr;
  if (isMandatory !== undefined) updates["isMandatory"] = isMandatory;
  if (isHostEditable !== undefined) updates["isHostEditable"] = isHostEditable;
  if (sortOrder !== undefined) updates["sortOrder"] = sortOrder;

  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No fields to update" }); return; }

  const [updated] = await db.update(policiesTable)
    .set(updates)
    .where(eq(policiesTable.id, policyId))
    .returning();

  if (!updated) { res.status(404).json({ error: "Policy not found" }); return; }
  res.json(updated);
});

// ── Admin: delete a policy ────────────────────────────────────────────────────

router.delete("/admin/policies/:id", async (req, res): Promise<void> => {
  if (req.session.role !== "super_admin") { res.status(403).json({ error: "Forbidden" }); return; }

  const policyId = Number(req.params["id"]);
  if (isNaN(policyId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [policy] = await db.select().from(policiesTable).where(eq(policiesTable.id, policyId));
  if (!policy) { res.status(404).json({ error: "Policy not found" }); return; }
  if (policy.isMandatory) { res.status(400).json({ error: "Cannot delete a mandatory policy" }); return; }

  await db.delete(propertyPoliciesTable).where(eq(propertyPoliciesTable.policyId, policyId));
  await db.delete(policiesTable).where(eq(policiesTable.id, policyId));
  res.json({ success: true });
});

export default router;
