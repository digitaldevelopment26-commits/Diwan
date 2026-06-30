import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { db, propertiesTable } from "@workspace/db";
import { canManageProperty, isSuperAdmin, requireAuth, requireRole } from "../middleware/auth";

const router: IRouter = Router();

router.get("/properties/featured", async (_req, res): Promise<void> => {
  const featuredProperties = await db
    .select()
    .from(propertiesTable)
    .where(and(eq(propertiesTable.featured, true), eq(propertiesTable.status, "approved")))
    .orderBy(sql`${propertiesTable.rating} DESC`)
    .limit(8);

  if (featuredProperties.length > 0) {
    res.json(featuredProperties);
    return;
  }

  const topApprovedProperties = await db
    .select()
    .from(propertiesTable)
    .where(eq(propertiesTable.status, "approved"))
    .orderBy(sql`${propertiesTable.rating} DESC`)
    .limit(8);

  res.json(topApprovedProperties);
});

router.get("/properties/cities", async (_req, res): Promise<void> => {
  const result = await db
    .select({ city: propertiesTable.city, count: sql<number>`count(*)::int` })
    .from(propertiesTable)
    .where(eq(propertiesTable.status, "approved"))
    .groupBy(propertiesTable.city)
    .orderBy(sql`count(*) DESC`);
  res.json(result);
});

router.get("/properties/stats", async (_req, res): Promise<void> => {
  const [totals] = await db.select({
    totalProperties: sql<number>`count(*)::int`,
    avgPricePerNight: sql<number>`avg(${propertiesTable.pricePerNight})::float`,
    topRatedCount: sql<number>`count(*) filter (where ${propertiesTable.rating} >= 4.5)::int`,
  }).from(propertiesTable);

  const byType = await db.select({
    type: propertiesTable.type,
    count: sql<number>`count(*)::int`,
  }).from(propertiesTable).groupBy(propertiesTable.type);

  res.json({ totalProperties: totals.totalProperties ?? 0, avgPricePerNight: totals.avgPricePerNight ?? 0, topRatedCount: totals.topRatedCount ?? 0, byType });
});

router.get("/properties", async (req, res): Promise<void> => {
  const { type, city, minPrice, maxPrice, guests, featured, ownerId, status } = req.query;

  const conditions = [];
  if (type && typeof type === "string") conditions.push(eq(propertiesTable.type, type));
  if (city && typeof city === "string") conditions.push(eq(propertiesTable.city, city));
  if (minPrice) conditions.push(gte(propertiesTable.pricePerNight, Number(minPrice)));
  if (maxPrice) conditions.push(lte(propertiesTable.pricePerNight, Number(maxPrice)));
  if (guests) conditions.push(gte(propertiesTable.maxGuests, Number(guests)));
  if (featured === "true") conditions.push(eq(propertiesTable.featured, true));
  if (ownerId) {
    const requestedOwnerId = Number(ownerId);
    if (req.session.role !== "super_admin" && req.session.userId !== requestedOwnerId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    conditions.push(eq(propertiesTable.ownerId, requestedOwnerId));
  }
  if (status && typeof status === "string") {
    if (req.session.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    conditions.push(eq(propertiesTable.status, status));
  } else if (!ownerId && req.session.role !== "super_admin") {
    conditions.push(eq(propertiesTable.status, "approved"));
  }

  const properties = await db
    .select()
    .from(propertiesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${propertiesTable.rating} DESC`);

  res.json(properties);
});

router.get("/properties/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid property ID" }); return; }
  const [property] = await db.select().from(propertiesTable).where(eq(propertiesTable.id, id));
  if (!property) { res.status(404).json({ error: "Property not found" }); return; }
  if (
    property.status !== "approved" &&
    !isSuperAdmin(req) &&
    property.ownerId !== req.session.userId
  ) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  res.json(property);
});

router.post("/properties", requireRole("owner", "super_admin"), async (req, res): Promise<void> => {
  const { name, nameAr, description, type, city, address, pricePerNight, maxGuests, bedrooms, bathrooms, hostName, amenities, images, latitude, longitude, ownerId, status } = req.body;
  if (!name || !description || !type || !city || !address || !pricePerNight || !maxGuests || !bedrooms || !bathrooms || !hostName) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }
  const resolvedOwnerId = req.session.role === "super_admin" && ownerId
    ? Number(ownerId)
    : req.session.userId;
  if (!resolvedOwnerId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [property] = await db.insert(propertiesTable).values({
    name, nameAr, description, type, city, address,
    pricePerNight: Number(pricePerNight),
    maxGuests: Number(maxGuests),
    bedrooms: Number(bedrooms),
    bathrooms: Number(bathrooms),
    hostName,
    amenities: amenities ?? [],
    images: images ?? [],
    latitude: latitude ? Number(latitude) : undefined,
    longitude: longitude ? Number(longitude) : undefined,
    ownerId: resolvedOwnerId,
    status: req.session.role === "super_admin" && status ? status : "pending",
  }).returning();
  res.status(201).json(property);
});

router.put("/properties/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid property ID" }); return; }

  if (!(await canManageProperty(req, res, id))) return;

  const { name, nameAr, description, type, city, address, pricePerNight, maxGuests, bedrooms, bathrooms, hostName, amenities, images, latitude, longitude, featured } = req.body;
  const updates: Partial<typeof propertiesTable.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (nameAr !== undefined) updates.nameAr = nameAr;
  if (description !== undefined) updates.description = description;
  if (type !== undefined) updates.type = type;
  if (city !== undefined) updates.city = city;
  if (address !== undefined) updates.address = address;
  if (pricePerNight !== undefined) updates.pricePerNight = Number(pricePerNight);
  if (maxGuests !== undefined) updates.maxGuests = Number(maxGuests);
  if (bedrooms !== undefined) updates.bedrooms = Number(bedrooms);
  if (bathrooms !== undefined) updates.bathrooms = Number(bathrooms);
  if (hostName !== undefined) updates.hostName = hostName;
  if (amenities !== undefined) updates.amenities = amenities;
  if (images !== undefined) updates.images = images;
  if (latitude !== undefined) updates.latitude = Number(latitude);
  if (longitude !== undefined) updates.longitude = Number(longitude);
  if (featured !== undefined && req.session.role === "super_admin") updates.featured = Boolean(featured);

  const [property] = await db.update(propertiesTable).set(updates).where(eq(propertiesTable.id, id)).returning();
  if (!property) { res.status(404).json({ error: "Property not found" }); return; }
  res.json(property);
});

router.patch("/properties/:id/status", requireRole("super_admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid property ID" }); return; }
  const { status } = req.body;
  if (!["pending", "approved", "inactive"].includes(status)) {
    res.status(400).json({ error: "Invalid status" }); return;
  }
  const [property] = await db.update(propertiesTable).set({ status }).where(eq(propertiesTable.id, id)).returning();
  if (!property) { res.status(404).json({ error: "Property not found" }); return; }
  res.json(property);
});

router.delete("/properties/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid property ID" }); return; }
  if (!(await canManageProperty(req, res, id))) return;

  const [property] = await db
    .update(propertiesTable)
    .set({ status: "inactive", featured: false })
    .where(eq(propertiesTable.id, id))
    .returning({ id: propertiesTable.id, status: propertiesTable.status });

  if (!property) { res.status(404).json({ error: "Property not found" }); return; }
  res.json({ success: true, id: property.id });
});

export default router;
