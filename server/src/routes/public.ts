import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, getPetAccess, requireRole, type AuthRequest } from "../middleware/auth";

export const publicRouter = Router();

// Owner Dashboard summary (VAC-2 + CARE-3)
publicRouter.get("/dashboard", authenticate, requireRole("OWNER"), async (req: AuthRequest, res) => {
  const user = req.user!;
  const todayKey =
    typeof req.query.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.dateKey)
      ? req.query.dateKey
      : new Date().toISOString().slice(0, 10);

  const now = new Date();
  const in14Days = new Date(now.getTime() + 14 * 86400000);
  const petWhere = { OR: [{ ownerId: user.userId }, { members: { some: { userId: user.userId } } }] };

  const [pets, appointments, schedules, vaccinations] = await Promise.all([
    prisma.pet.findMany({ where: petWhere, orderBy: { createdAt: "desc" } }),
    prisma.appointment.findMany({
      where: { ownerId: user.userId, status: { in: ["PENDING", "CONFIRMED", "IN_PROGRESS"] } },
      include: {
        pet: { select: { id: true, name: true, species: true } },
        vet: { include: { user: { select: { name: true } } } },
      },
      orderBy: { scheduledAt: "asc" },
      take: 5,
    }),
    prisma.careSchedule.findMany({
      where: { pet: petWhere },
      include: {
        pet: { select: { id: true, name: true } },
        logs: { where: { dateKey: todayKey }, include: { doneBy: { select: { name: true } } } },
      },
      orderBy: { timeOfDay: "asc" },
    }),
    prisma.vaccination.findMany({
      where: { pet: petWhere, nextDueAt: { not: null } },
      include: { pet: { select: { id: true, name: true } } },
      orderBy: { nextDueAt: "asc" },
    }),
  ]);

  res.json({
    pets,
    appointments,
    schedules,
    overdueVaccines: vaccinations.filter((v) => v.nextDueAt && v.nextDueAt < now),
    dueSoonVaccines: vaccinations.filter(
      (v) => v.nextDueAt && v.nextDueAt >= now && v.nextDueAt <= in14Days
    ),
  });
});

// Toggle daily care log (CARE-2)
publicRouter.post("/schedules/:id/logs", authenticate, async (req: AuthRequest, res) => {
  const scheduleId = String(req.params.id);
  const schedule = await prisma.careSchedule.findUnique({ where: { id: scheduleId } });
  if (!schedule) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }

  const access = await getPetAccess(schedule.petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const dateKey =
    typeof req.body.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateKey)
      ? req.body.dateKey
      : new Date().toISOString().slice(0, 10);

  const existing = await prisma.careLog.findUnique({
    where: { scheduleId_dateKey: { scheduleId, dateKey } },
  });

  if (existing) {
    await prisma.careLog.delete({ where: { id: existing.id } });
    res.json({ completed: false });
    return;
  }

  const log = await prisma.careLog.create({
    data: { scheduleId, doneById: req.user!.userId, dateKey },
    include: { doneBy: { select: { name: true } } },
  });
  res.status(201).json({ completed: true, log });
});

// Public read-only shared pet record (DOC-3)
publicRouter.get("/share/:token", async (req, res) => {
  const token = String(req.params.token);
  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: {
      pet: {
        include: {
          vaccinations: { orderBy: { administeredAt: "desc" } },
          medicalRecords: {
            include: { vet: { include: { user: { select: { name: true } } } } },
            orderBy: { visitDate: "desc" },
          },
          documents: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  if (!link || link.revoked || link.expiresAt < new Date()) {
    res.status(404).json({ error: "Share link has expired, been revoked, or does not exist." });
    return;
  }

  res.json({ pet: link.pet, expiresAt: link.expiresAt });
});
