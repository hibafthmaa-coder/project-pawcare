import type { Request, Response, NextFunction } from "express";
import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET ?? process.env.AUTH_SECRET ?? "pawcare-local-dev-secret-key-2026-change-me";
  return new TextEncoder().encode(secret);
}

export async function signToken(payload: AuthUser): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Not logged in" });
    return;
  }

  const token = header.slice(7);
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== "string") {
      res.status(401).json({ error: "Invalid token" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, name: true, role: true, isBlocked: true },
    });

    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    if (user.isBlocked) {
      res.status(403).json({ error: "Account is blocked by an administrator" });
      return;
    }

    req.user = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Not logged in" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

export async function getPetAccess(
  petId: string,
  user: AuthUser
): Promise<"OWNER" | "EDIT" | "VIEW" | "VET" | null> {
  const pet = await prisma.pet.findUnique({
    where: { id: petId },
    include: { members: { where: { userId: user.userId } } },
  });
  if (!pet) return null;

  if (user.role === "OWNER") {
    if (pet.ownerId === user.userId) return "OWNER";
    return pet.members[0]?.permission ?? null;
  }

  if (user.role === "VET") {
    const vet = await prisma.vetProfile.findUnique({
      where: { userId: user.userId },
      select: { clinicId: true },
    });
    if (!vet) return null;
    const hasAppt = await prisma.appointment.findFirst({
      where: { petId, clinicId: vet.clinicId },
      select: { id: true },
    });
    return hasAppt ? "VET" : null;
  }

  return null;
}
