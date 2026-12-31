import { Router } from "express";
import crypto from "crypto";
import { prisma } from "../lib/prisma";
import { authenticate, getPetAccess, requireRole, type AuthRequest } from "../middleware/auth";
import {
  careScheduleSchema,
  documentSchema,
  petMemberSchema,
  petSchema,
  shareLinkSchema,
  vaccinationSchema,
  weightRecordSchema,
} from "../validators/schemas";

export const petsRouter = Router();
petsRouter.use(authenticate);

petsRouter.get("/", async (req: AuthRequest, res) => {
  const user = req.user!;
  let where = {};
  if (user.role === "OWNER") {
    where = { OR: [{ ownerId: user.userId }, { members: { some: { userId: user.userId } } }] };
  } else if (user.role === "VET") {
    const vet = await prisma.vetProfile.findUnique({ where: { userId: user.userId } });
    where = vet ? { appointments: { some: { clinicId: vet.clinicId } } } : { id: "__none__" };
  } else {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const pets = await prisma.pet.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { appointments: true, medicalRecords: true, vaccinations: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json({ pets });
});

petsRouter.post("/", requireRole("OWNER"), async (req: AuthRequest, res) => {
  const parsed = petSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid pet data" });
    return;
  }

  const { birthDate, weightKg, ...rest } = parsed.data;
  const numericWeight = typeof weightKg === "number" ? weightKg : null;

  const pet = await prisma.pet.create({
    data: {
      ...rest,
      ownerId: req.user!.userId,
      birthDate: birthDate ? new Date(birthDate) : null,
      weightKg: numericWeight,
      ...(numericWeight ? { weightRecords: { create: { weightKg: numericWeight } } } : {}),
    },
  });

  res.status(201).json({ pet });
});

petsRouter.get("/:id", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (!access) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const todayKey =
    typeof req.query.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.dateKey)
      ? req.query.dateKey
      : new Date().toISOString().slice(0, 10);

  const pet = await prisma.pet.findUnique({
    where: { id: petId },
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true } },
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      appointments: {
        include: { vet: { include: { user: { select: { name: true } } } } },
        orderBy: { scheduledAt: "desc" },
      },
      medicalRecords: {
        include: { vet: { include: { user: { select: { name: true } } } } },
        orderBy: { visitDate: "desc" },
      },
      vaccinations: { orderBy: { administeredAt: "desc" } },
      weightRecords: { orderBy: { recordedOn: "asc" } },
      documents: { orderBy: { createdAt: "desc" } },
      shareLinks: { orderBy: { createdAt: "desc" } },
      careSchedules: {
        include: {
          logs: {
            where: { dateKey: todayKey },
            include: { doneBy: { select: { name: true } } },
          },
        },
        orderBy: { timeOfDay: "asc" },
      },
    },
  });

  if (!pet) {
    res.status(404).json({ error: "Pet not found" });
    return;
  }

  res.json({ pet, access });
});

petsRouter.patch("/:id", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const parsed = petSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid pet data" });
    return;
  }

  const { birthDate, weightKg, ...rest } = parsed.data;
  const pet = await prisma.pet.update({
    where: { id: petId },
    data: {
      ...rest,
      ...(birthDate !== undefined ? { birthDate: birthDate ? new Date(birthDate) : null } : {}),
      ...(weightKg !== undefined ? { weightKg: typeof weightKg === "number" ? weightKg : null } : {}),
    },
  });

  res.json({ pet });
});

petsRouter.delete("/:id", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER") {
    res.status(403).json({ error: "Only the primary owner can delete a pet" });
    return;
  }

  await prisma.pet.delete({ where: { id: petId } });
  res.json({ ok: true });
});

// Family Sharing (CARE-4)
petsRouter.post("/:id/members", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER") {
    res.status(403).json({ error: "Only the primary owner can invite members" });
    return;
  }

  const parsed = petMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid email" });
    return;
  }

  const targetUser = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (!targetUser || targetUser.role !== "OWNER") {
    res.status(404).json({ error: "No pet owner account found with that email." });
    return;
  }
  if (targetUser.id === req.user!.userId) {
    res.status(400).json({ error: "You already own this pet" });
    return;
  }

  const member = await prisma.petMember.upsert({
    where: { petId_userId: { petId, userId: targetUser.id } },
    update: { permission: parsed.data.permission },
    create: { petId, userId: targetUser.id, permission: parsed.data.permission },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  res.status(201).json({ member });
});

petsRouter.delete("/:id/members/:userId", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const userId = String(req.params.userId);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await prisma.petMember.delete({ where: { petId_userId: { petId, userId } } });
  res.json({ ok: true });
});

// Vaccinations (VAC-1)
petsRouter.post("/:id/vaccinations", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = vaccinationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid vaccination" });
    return;
  }
  const vaccination = await prisma.vaccination.create({
    data: {
      petId,
      vaccineName: parsed.data.vaccineName,
      administeredAt: new Date(parsed.data.administeredAt),
      nextDueAt: parsed.data.nextDueAt ? new Date(parsed.data.nextDueAt) : null,
      notes: parsed.data.notes || null,
    },
  });
  res.status(201).json({ vaccination });
});

petsRouter.delete("/:id/vaccinations/:vaccinationId", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const vaccinationId = String(req.params.vaccinationId);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await prisma.vaccination.delete({ where: { id: vaccinationId } });
  res.json({ ok: true });
});

// Care Schedules (CARE-1)
petsRouter.post("/:id/schedules", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = careScheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid schedule" });
    return;
  }
  const schedule = await prisma.careSchedule.create({
    data: { petId, ...parsed.data },
  });
  res.status(201).json({ schedule });
});

// Weights (CARE-5)
petsRouter.post("/:id/weights", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = weightRecordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid weight" });
    return;
  }
  const record = await prisma.$transaction(async (tx) => {
    const created = await tx.weightRecord.create({
      data: {
        petId,
        weightKg: parsed.data.weightKg,
        recordedOn: parsed.data.recordedOn ? new Date(parsed.data.recordedOn) : new Date(),
      },
    });
    await tx.pet.update({ where: { id: petId }, data: { weightKg: parsed.data.weightKg } });
    return created;
  });
  res.status(201).json({ record });
});

// Documents (DOC-1)
petsRouter.post("/:id/documents", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = documentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid document" });
    return;
  }
  const document = await prisma.document.create({
    data: {
      petId,
      title: parsed.data.title,
      fileUrl: parsed.data.fileUrl,
      mimeType: parsed.data.mimeType,
      uploadedById: req.user!.userId,
    },
  });
  res.status(201).json({ document });
});

// Share Links (DOC-2, DOC-4)
petsRouter.post("/:id/share", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = shareLinkSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid expiry" });
    return;
  }
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + parsed.data.expiryDays * 86400000);
  const shareLink = await prisma.shareLink.create({ data: { petId, token, expiresAt } });
  res.status(201).json({ shareLink });
});

petsRouter.patch("/:id/share/:linkId/revoke", async (req: AuthRequest, res) => {
  const petId = String(req.params.id);
  const linkId = String(req.params.linkId);
  const access = await getPetAccess(petId, req.user!);
  if (access !== "OWNER" && access !== "EDIT") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const shareLink = await prisma.shareLink.update({
    where: { id: linkId },
    data: { revoked: true },
  });
  res.json({ shareLink });
});
