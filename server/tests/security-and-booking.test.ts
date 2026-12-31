import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { signToken } from "../src/middleware/auth";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  pet: {
    findUnique: vi.fn(),
  },
  slot: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  appointment: {
    create: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("../src/lib/prisma", () => ({
  prisma: mockPrisma,
}));

const app = createApp();

describe("PawCare P0 Security & Booking Rules", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects blocked users on protected endpoints (ADM-4)", async () => {
    const token = await signToken({
      userId: "user-blocked",
      email: "blocked@pawcare.dev",
      name: "Blocked User",
      role: "OWNER",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-blocked",
      email: "blocked@pawcare.dev",
      name: "Blocked User",
      role: "OWNER",
      isBlocked: true,
    });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/blocked/i);
  });

  it("forbids Owner A from reading Owner B's pet (PET-2)", async () => {
    const ownerAToken = await signToken({
      userId: "owner-a",
      email: "a@pawcare.dev",
      name: "Owner A",
      role: "OWNER",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "owner-a",
      email: "a@pawcare.dev",
      name: "Owner A",
      role: "OWNER",
      isBlocked: false,
    });

    // Pet belongs to owner-b and has no shared members for owner-a
    mockPrisma.pet.findUnique.mockResolvedValue({
      id: "pet-b",
      ownerId: "owner-b",
      members: [],
    });

    const res = await request(app)
      .get("/api/pets/pet-b")
      .set("Authorization", `Bearer ${ownerAToken}`);

    expect(res.status).toBe(403);
  });

  it("returns 409 Conflict when booking an already-booked slot (APT-2)", async () => {
    const ownerToken = await signToken({
      userId: "owner-a",
      email: "a@pawcare.dev",
      name: "Owner A",
      role: "OWNER",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "owner-a",
      email: "a@pawcare.dev",
      name: "Owner A",
      role: "OWNER",
      isBlocked: false,
    });

    mockPrisma.pet.findUnique.mockResolvedValue({
      id: "pet-a",
      ownerId: "owner-a",
      members: [],
    });

    mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => unknown) => {
      mockPrisma.slot.findUnique.mockResolvedValue({
        id: "slot-1",
        isBooked: true,
        clinic: { status: "APPROVED" },
      });
      return fn(mockPrisma);
    });

    const res = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        petId: "pet-a",
        slotId: "slot-1",
        serviceType: "Annual Wellness Exam",
        reason: "Yearly checkup",
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already|booked/i);
  });

  it("blocks non-admin users from admin routes with 403", async () => {
    const ownerToken = await signToken({
      userId: "owner-a",
      email: "a@pawcare.dev",
      name: "Owner A",
      role: "OWNER",
    });

    mockPrisma.user.findUnique.mockResolvedValue({
      id: "owner-a",
      email: "a@pawcare.dev",
      name: "Owner A",
      role: "OWNER",
      isBlocked: false,
    });

    const res = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(403);
  });
});
