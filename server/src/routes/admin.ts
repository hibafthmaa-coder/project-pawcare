import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole, type AuthRequest } from "../middleware/auth";

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole("ADMIN"));

adminRouter.get("/overview", async (_req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [totalUsers, totalPets, weeklyAppointments, clinics, users] = await Promise.all([
    prisma.user.count(),
    prisma.pet.count(),
    prisma.appointment.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.clinic.findMany({
      include: { reviewedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, isBlocked: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  res.json({
    stats: {
      totalUsers,
      totalPets,
      weeklyAppointments,
      pendingClinics: clinics.filter((c) => c.status === "PENDING").length,
    },
    clinics,
    users,
  });
});

adminRouter.patch("/clinics/:id", async (req: AuthRequest, res) => {
  const clinicId = String(req.params.id);
  const status = req.body.status;
  if (status !== "APPROVED" && status !== "REJECTED") {
    res.status(400).json({ error: "Status must be APPROVED or REJECTED" });
    return;
  }

  const clinic = await prisma.clinic.update({
    where: { id: clinicId },
    data: { status, reviewedById: req.user!.userId, reviewedAt: new Date() },
  });
  res.json({ clinic });
});

adminRouter.patch("/users/:id/block", async (req: AuthRequest, res) => {
  const userId = String(req.params.id);
  if (userId === req.user!.userId) {
    res.status(400).json({ error: "You cannot block your own admin account" });
    return;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { isBlocked: Boolean(req.body.isBlocked) },
    select: { id: true, email: true, name: true, role: true, isBlocked: true },
  });
  res.json({ user });
});
