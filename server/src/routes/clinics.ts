import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole, type AuthRequest } from "../middleware/auth";
import { slotSchema } from "../validators/schemas";

export const clinicsRouter = Router();

// Approved clinics + free slots for owners (CLN-2)
clinicsRouter.get("/clinics", authenticate, async (_req, res) => {
  const clinics = await prisma.clinic.findMany({
    where: { status: "APPROVED" },
    include: {
      slots: {
        where: { isBooked: false, startTime: { gte: new Date() } },
        include: { vet: { include: { user: { select: { name: true } } } } },
        orderBy: { startTime: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });
  res.json({ clinics });
});

// Vet's own clinic + slots
clinicsRouter.get("/clinic/me", authenticate, requireRole("VET"), async (req: AuthRequest, res) => {
  const vet = await prisma.vetProfile.findUnique({
    where: { userId: req.user!.userId },
    include: {
      clinic: {
        include: {
          slots: {
            where: { startTime: { gte: new Date() } },
            orderBy: { startTime: "asc" },
          },
        },
      },
    },
  });
  if (!vet) {
    res.status(404).json({ error: "Vet profile not found" });
    return;
  }
  res.json({ clinic: vet.clinic, vetId: vet.id });
});

clinicsRouter.post("/slots", authenticate, requireRole("VET"), async (req: AuthRequest, res) => {
  const vet = await prisma.vetProfile.findUnique({
    where: { userId: req.user!.userId },
    include: { clinic: true },
  });
  if (!vet) {
    res.status(404).json({ error: "Vet profile not found" });
    return;
  }
  if (vet.clinic.status !== "APPROVED") {
    res.status(403).json({ error: "Your clinic must be approved before publishing slots" });
    return;
  }

  const parsed = slotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid slot" });
    return;
  }

  const startTime = new Date(parsed.data.startTime);
  const endTime = new Date(startTime.getTime() + parsed.data.durationMinutes * 60000);
  const slot = await prisma.slot.create({
    data: { clinicId: vet.clinicId, vetId: vet.id, startTime, endTime, isBooked: false },
  });
  res.status(201).json({ slot });
});

clinicsRouter.delete("/slots/:id", authenticate, requireRole("VET"), async (req: AuthRequest, res) => {
  const slotId = String(req.params.id);
  const vet = await prisma.vetProfile.findUnique({ where: { userId: req.user!.userId } });
  const slot = await prisma.slot.findUnique({ where: { id: slotId } });

  if (!slot) {
    res.status(404).json({ error: "Slot not found" });
    return;
  }
  if (!vet || slot.clinicId !== vet.clinicId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (slot.isBooked) {
    res.status(409).json({ error: "Cannot delete a booked slot" });
    return;
  }

  await prisma.slot.delete({ where: { id: slotId } });
  res.json({ ok: true });
});
