import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, roomsTable, propertiesTable } from "@workspace/db";
import { canManageProperty, requireAuth } from "../middleware/auth";

const router: IRouter = Router();

router.get("/rooms", async (req, res): Promise<void> => {
  const { propertyId, type, available } = req.query;

  const conditions = [];
  if (propertyId) conditions.push(eq(roomsTable.propertyId, Number(propertyId)));
  if (type && typeof type === "string") conditions.push(eq(roomsTable.type, type));
  if (available !== undefined) conditions.push(eq(roomsTable.available, available === "true"));

  const rooms = await db
    .select({
      id: roomsTable.id,
      propertyId: roomsTable.propertyId,
      name: roomsTable.name,
      nameAr: roomsTable.nameAr,
      type: roomsTable.type,
      maxGuests: roomsTable.maxGuests,
      bedrooms: roomsTable.bedrooms,
      bathrooms: roomsTable.bathrooms,
      pricePerNight: roomsTable.pricePerNight,
      amenities: roomsTable.amenities,
      images: roomsTable.images,
      available: roomsTable.available,
      createdAt: roomsTable.createdAt,
      property: {
        id: propertiesTable.id,
        name: propertiesTable.name,
        city: propertiesTable.city,
        type: propertiesTable.type,
      },
    })
    .from(roomsTable)
    .leftJoin(propertiesTable, eq(roomsTable.propertyId, propertiesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  res.json(rooms);
});

router.get("/rooms/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid room ID" });
    return;
  }

  const [room] = await db
    .select({
      id: roomsTable.id,
      propertyId: roomsTable.propertyId,
      name: roomsTable.name,
      nameAr: roomsTable.nameAr,
      type: roomsTable.type,
      maxGuests: roomsTable.maxGuests,
      bedrooms: roomsTable.bedrooms,
      bathrooms: roomsTable.bathrooms,
      pricePerNight: roomsTable.pricePerNight,
      amenities: roomsTable.amenities,
      images: roomsTable.images,
      available: roomsTable.available,
      createdAt: roomsTable.createdAt,
      property: {
        id: propertiesTable.id,
        name: propertiesTable.name,
        nameAr: propertiesTable.nameAr,
        city: propertiesTable.city,
        type: propertiesTable.type,
        address: propertiesTable.address,
      },
    })
    .from(roomsTable)
    .leftJoin(propertiesTable, eq(roomsTable.propertyId, propertiesTable.id))
    .where(eq(roomsTable.id, id));

  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  res.json(room);
});

router.post("/rooms", requireAuth, async (req, res): Promise<void> => {
  const { propertyId, name, nameAr, type, maxGuests, bedrooms, bathrooms, pricePerNight, amenities, images } = req.body;

  if (!propertyId || !name || !type || !maxGuests || !pricePerNight) {
    res.status(400).json({ error: "Missing required fields: propertyId, name, type, maxGuests, pricePerNight" });
    return;
  }

  const [property] = await db.select().from(propertiesTable).where(eq(propertiesTable.id, Number(propertyId)));
  if (!property) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  if (!(await canManageProperty(req, res, property.id))) return;

  const [room] = await db
    .insert(roomsTable)
    .values({
      propertyId: Number(propertyId),
      name,
      nameAr,
      type,
      maxGuests: Number(maxGuests),
      bedrooms: bedrooms ? Number(bedrooms) : 1,
      bathrooms: bathrooms ? Number(bathrooms) : 1,
      pricePerNight: Number(pricePerNight),
      amenities: amenities ?? [],
      images: images ?? [],
      available: true,
    })
    .returning();

  res.status(201).json(room);
});

router.patch("/rooms/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid room ID" });
    return;
  }

  const [existing] = await db
    .select({ propertyId: roomsTable.propertyId })
    .from(roomsTable)
    .where(eq(roomsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  if (!(await canManageProperty(req, res, existing.propertyId))) return;

  const { name, nameAr, type, maxGuests, bedrooms, bathrooms, pricePerNight, amenities, images, available, totalRooms, availableRooms, roomStatus } = req.body;

  const updates: Partial<typeof roomsTable.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (nameAr !== undefined) updates.nameAr = nameAr;
  if (type !== undefined) updates.type = type;
  if (maxGuests !== undefined) updates.maxGuests = Number(maxGuests);
  if (bedrooms !== undefined) updates.bedrooms = Number(bedrooms);
  if (bathrooms !== undefined) updates.bathrooms = Number(bathrooms);
  if (pricePerNight !== undefined) updates.pricePerNight = Number(pricePerNight);
  if (amenities !== undefined) updates.amenities = amenities;
  if (images !== undefined) updates.images = images;
  if (available !== undefined) updates.available = Boolean(available);
  if (totalRooms !== undefined) updates.totalRooms = Number(totalRooms);
  if (availableRooms !== undefined) updates.availableRooms = Number(availableRooms);
  if (roomStatus !== undefined) updates.roomStatus = roomStatus;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [room] = await db
    .update(roomsTable)
    .set(updates)
    .where(eq(roomsTable.id, id))
    .returning();

  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  res.json(room);
});

router.delete("/rooms/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid room ID" });
    return;
  }

  const [existing] = await db
    .select({ propertyId: roomsTable.propertyId })
    .from(roomsTable)
    .where(eq(roomsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  if (!(await canManageProperty(req, res, existing.propertyId))) return;

  const [room] = await db.delete(roomsTable).where(eq(roomsTable.id, id)).returning();
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  res.json({ success: true, id: room.id });
});

export default router;
