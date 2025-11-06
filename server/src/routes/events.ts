import { Router } from "express";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { z } from "zod";

const router = Router();

router.use(requireAuth);

router.get("/", async (req: AuthRequest, res) => {
  const events = await prisma.event.findMany({ where: { ownerId: req.userId! }, orderBy: { startTime: "asc" } });
  res.json(events);
});

const createSchema = z.object({
  title: z.string().min(1),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  status: z.enum(["BUSY", "SWAPPABLE", "SWAP_PENDING"]).optional(),
});

router.post("/", async (req: AuthRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const { title, startTime, endTime, status } = parsed.data;
  const event = await prisma.event.create({
    data: { title, startTime: new Date(startTime), endTime: new Date(endTime), status: status ?? "BUSY", ownerId: req.userId! },
  });
  res.status(201).json(event);
});

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  status: z.enum(["BUSY", "SWAPPABLE", "SWAP_PENDING"]).optional(),
});

router.patch("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id as string;
  if (!id) return res.status(400).json({ error: "Missing id" });
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== req.userId) return res.status(404).json({ error: "Not found" });
  const data: any = {};
  if (parsed.data.title !== undefined) data.title = parsed.data.title;
  if (parsed.data.startTime !== undefined) data.startTime = new Date(parsed.data.startTime);
  if (parsed.data.endTime !== undefined) data.endTime = new Date(parsed.data.endTime);
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  const updated = await prisma.event.update({ where: { id }, data });
  res.json(updated);
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const id = req.params.id as string;
  if (!id) return res.status(400).json({ error: "Missing id" });
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== req.userId) return res.status(404).json({ error: "Not found" });
  await prisma.event.delete({ where: { id } });
  res.status(204).end();
});

export default router;
