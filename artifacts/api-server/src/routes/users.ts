import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router: IRouter = Router();

const publicUserFields = {
  id: usersTable.id,
  name: usersTable.name,
  email: usersTable.email,
  phone: usersTable.phone,
  role: usersTable.role,
  status: usersTable.status,
  avatarUrl: usersTable.avatarUrl,
  createdAt: usersTable.createdAt,
};

router.get("/users", requireRole("super_admin"), async (_req, res): Promise<void> => {
  const users = await db.select(publicUserFields).from(usersTable);
  res.json(users);
});

router.get("/users/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  if (req.session.role !== "super_admin" && req.session.userId !== id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [user] = await db
    .select(publicUserFields)
    .from(usersTable)
    .where(eq(usersTable.id, id));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(user);
});

export default router;
