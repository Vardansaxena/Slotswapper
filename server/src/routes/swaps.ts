import { Router } from "express";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

const router = Router();

router.use(requireAuth);

router.get("/swappable-slots", async (req: AuthRequest, res) => {
  const events = await prisma.event.findMany({ where: { status: "SWAPPABLE", NOT: { ownerId: req.userId! } }, orderBy: { startTime: "asc" } });
  res.json(events);
});

const requestSchema = z.object({ mySlotId: z.string().min(1), theirSlotId: z.string().min(1) });

router.post("/swap-request", async (req: AuthRequest, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const { mySlotId, theirSlotId } = parsed.data;
  const requesterId = req.userId!;
  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const my = await tx.event.findUnique({ where: { id: mySlotId } });
    const their = await tx.event.findUnique({ where: { id: theirSlotId } });
    if (!my || !their) throw new Error("NotFound");
    if (my.ownerId !== requesterId) throw new Error("Forbidden");
    if (my.status !== "SWAPPABLE" || their.status !== "SWAPPABLE") throw new Error("NotSwappable");
    if (their.ownerId === requesterId) throw new Error("OwnSlot");
    const created = await tx.swapRequest.create({
      data: {
        requesterId,
        responderId: their.ownerId,
        mySlotId,
        theirSlotId,
        status: "PENDING",
      },
    });
    await tx.event.update({ where: { id: mySlotId }, data: { status: "SWAP_PENDING" } });
    await tx.event.update({ where: { id: theirSlotId }, data: { status: "SWAP_PENDING" } });
    return created;
  });
  res.status(201).json(result);
});

const responseSchema = z.object({ accept: z.boolean() });

// List outgoing requests for current user
router.get("/requests/outgoing", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const rows = await prisma.swapRequest.findMany({
    where: { requesterId: userId },
    orderBy: { createdAt: "desc" },
    include: { mySlot: true, theirSlot: true },
  });
  res.json(rows);
});

// List incoming requests for current user
router.get("/requests/incoming", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const rows = await prisma.swapRequest.findMany({
    where: { responderId: userId },
    orderBy: { createdAt: "desc" },
    include: { mySlot: true, theirSlot: true },
  });
  res.json(rows);
});

router.post("/swap-response/:id", async (req: AuthRequest, res) => {
  const id = req.params.id as string;
  if (!id) return res.status(400).json({ error: "Missing id" });
  const parsed = responseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const accept = parsed.data.accept;
  const userId = req.userId!;
  try {
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const reqRow = await tx.swapRequest.findUnique({ where: { id } });
      if (!reqRow) throw new Error("NotFound");
      if (reqRow.status !== "PENDING") throw new Error("InvalidState");
      if (reqRow.responderId !== userId) throw new Error("Forbidden");
      const my = await tx.event.findUnique({ where: { id: reqRow.mySlotId } });
      const their = await tx.event.findUnique({ where: { id: reqRow.theirSlotId } });
      if (!my || !their) throw new Error("NotFound");
      if (!accept) {
        await tx.swapRequest.update({ where: { id }, data: { status: "REJECTED" } });
        await tx.event.update({ where: { id: my.id }, data: { status: "SWAPPABLE" } });
        await tx.event.update({ where: { id: their.id }, data: { status: "SWAPPABLE" } });
        return { status: "REJECTED" };
      }
      if (my.status !== "SWAP_PENDING" || their.status !== "SWAP_PENDING") throw new Error("InvalidState");
      const myOwner = my.ownerId;
      const theirOwner = their.ownerId;
      await tx.event.update({ where: { id: my.id }, data: { ownerId: theirOwner, status: "BUSY" } });
      await tx.event.update({ where: { id: their.id }, data: { ownerId: myOwner, status: "BUSY" } });
      await tx.swapRequest.update({ where: { id }, data: { status: "ACCEPTED" } });
      return { status: "ACCEPTED" };
    });
    res.json(result);
  } catch (e: any) {
    if (e.message === "NotFound") return res.status(404).json({ error: "Not found" });
    if (e.message === "Forbidden") return res.status(403).json({ error: "Forbidden" });
    if (e.message === "InvalidState") return res.status(409).json({ error: "Invalid state" });
    res.status(400).json({ error: "Bad request" });
  }
});

export default router;
