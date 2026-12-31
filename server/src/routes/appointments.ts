import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate, getPetAccess, requireRole, type AuthRequest } from "../middleware/auth";
import { appointmentSchema, appointmentStatusSchema, medicalRecordSchema } from "../validators/schemas";

export const appointmentsRouter = Router();
appointmentsRouter.use(authenticate);

appointmentsRouter.get("/", async (req: AuthRequest, res) => {
  const user = req.user!;
  let where = {};
  if (user.role === "OWNER") {
    where = { ownerId: user.userId };
  } else if (user.role === "VET") {
    const vet = await prisma.vetProfile.findUnique({ where: { userId: user.userId } });
    where = vet ? { clinicId: vet.clinicId } : { id: "__none__" };
  } else {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      pet: { select: { id: true, name: true, species: true, breed: true } },
      owner: { select: { id: true, name: true, email: true, phone: true } },
      vet: { include: { user: { select: { name: true } } } },
      clinic: { select: { name: true } },
      medicalRecord: true,
    },
    orderBy: { scheduledAt: "desc" },
  });

  res.json({ appointments });
});

appointmentsRouter.post("/", requireRole("OWNER"), async (req: AuthRequest, res) => {
  const parsed = appointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid appointment" });
    return;
  }

  const access = await getPetAccess(parsed.data.petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const pet = await prisma.pet.findUnique({ where: { id: parsed.data.petId } });
  if (!pet) {
    res.status(404).json({ error: "Pet not found" });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const slot = await tx.slot.findUnique({
      where: { id: parsed.data.slotId },
      include: { clinic: true },
    });
    if (!slot) return { error: "Selected slot not found", status: 404 as const };
    if (slot.clinic.status !== "APPROVED") {
      return { error: "Clinic is not approved for booking", status: 403 as const };
    }
    if (slot.isBooked) {
      return { error: "This slot was just booked by someone else. Please pick another.", status: 409 as const };
    }

    await tx.slot.update({ where: { id: slot.id }, data: { isBooked: true } });

    const appointment = await tx.appointment.create({
      data: {
        petId: pet.id,
        ownerId: pet.ownerId,
        vetId: slot.vetId,
        clinicId: slot.clinicId,
        slotId: slot.id,
        scheduledAt: slot.startTime,
        serviceType: parsed.data.serviceType,
        reason: parsed.data.reason,
        status: "PENDING",
      },
    });
    return { appointment, status: 201 as const };
  });

  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({ appointment: result.appointment });
});

appointmentsRouter.patch("/:id", async (req: AuthRequest, res) => {
  const user = req.user!;
  if (user.role === "ADMIN") {
    res.status(403).json({ error: "Admins cannot edit appointments" });
    return;
  }

  const appointmentId = String(req.params.id);
  const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!existing) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const parsed = appointmentStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid status" });
    return;
  }

  if (user.role === "OWNER") {
    if (existing.ownerId !== user.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    if (parsed.data.status !== "CANCELLED") {
      res.status(403).json({ error: "Owners can only cancel appointments" });
      return;
    }
  } else if (user.role === "VET") {
    const vet = await prisma.vetProfile.findUnique({ where: { userId: user.userId } });
    if (!vet || vet.clinicId !== existing.clinicId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const appointment = await prisma.$transaction(async (tx) => {
    if (parsed.data.status === "CANCELLED" && existing.slotId) {
      await tx.slot.update({ where: { id: existing.slotId }, data: { isBooked: false } });
    }
    return tx.appointment.update({
      where: { id: appointmentId },
      data: {
        status: parsed.data.status,
        ...(parsed.data.status === "CANCELLED" ? { slotId: null } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      },
    });
  });

  res.json({ appointment });
});

// Vet logs visit notes (APT-5)
appointmentsRouter.post("/medical-records", requireRole("VET"), async (req: AuthRequest, res) => {
  const parsed = medicalRecordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid medical record" });
    return;
  }

  const vet = await prisma.vetProfile.findUnique({ where: { userId: req.user!.userId } });
  if (!vet) {
    res.status(404).json({ error: "Vet profile not found" });
    return;
  }

  const { petId, appointmentId, diagnosis, treatment, prescription, notes, vaccineName, vaccineNextDueAt } =
    parsed.data;

  const record = await prisma.medicalRecord.create({
    data: {
      petId,
      vetId: vet.id,
      appointmentId: appointmentId || null,
      diagnosis,
      treatment,
      prescription: prescription || null,
      notes: notes || null,
    },
  });

  if (appointmentId) {
    await prisma.appointment.update({ where: { id: appointmentId }, data: { status: "COMPLETED" } });
  }
  if (vaccineName && vaccineName.trim().length > 0) {
    await prisma.vaccination.create({
      data: {
        petId,
        vetId: vet.id,
        vaccineName: vaccineName.trim(),
        administeredAt: new Date(),
        nextDueAt: vaccineNextDueAt ? new Date(vaccineNextDueAt) : null,
      },
    });
  }

  res.status(201).json({ record });
});
