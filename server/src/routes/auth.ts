import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { authenticate, signToken, type AuthRequest } from "../middleware/auth";
import { loginSchema, registerSchema } from "../validators/schemas";

export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      role: parsed.data.role,
    },
  });

  if (parsed.data.role === "VET") {
    const clinic = await prisma.clinic.create({
      data: {
        name: parsed.data.clinicName || `${parsed.data.name}'s Veterinary Clinic`,
        address: parsed.data.clinicAddress || "Address pending verification",
        phone: parsed.data.phone || "Pending",
        email,
        status: "PENDING",
      },
    });
    await prisma.vetProfile.create({
      data: {
        userId: user.id,
        clinicId: clinic.id,
        specialty: parsed.data.specialty || "General Practice",
        licenseNumber:
          parsed.data.licenseNumber || `VET-${Math.floor(10000 + Math.random() * 90000)}`,
      },
    });
  }

  const token = await signToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  if (user.isBlocked) {
    res.status(403).json({ error: "This account has been blocked by an administrator." });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = await signToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

authRouter.get("/me", authenticate, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});
