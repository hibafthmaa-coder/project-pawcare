import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().trim().optional(),
  role: z.enum(["OWNER", "VET"]).default("OWNER"),
  clinicName: z.string().trim().optional(),
  clinicAddress: z.string().trim().optional(),
  specialty: z.string().trim().optional(),
  licenseNumber: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const petSchema = z.object({
  name: z.string().trim().min(1, "Pet name is required"),
  species: z.string().trim().min(1, "Species is required"),
  breed: z.string().trim().optional(),
  sex: z.string().trim().optional(),
  birthDate: z.string().optional(),
  weightKg: z.coerce.number().positive("Weight must be positive").optional().or(z.literal("")),
  microchipId: z.string().trim().optional(),
  allergies: z.string().trim().optional(),
  dietNotes: z.string().trim().optional(),
  photoUrl: z.string().optional(),
  avatarTone: z.enum(["amber", "teal", "rose", "indigo", "emerald"]).default("amber"),
});

export const appointmentSchema = z.object({
  petId: z.string().min(1, "Please select a pet"),
  slotId: z.string().min(1, "Please select an available slot"),
  serviceType: z.string().trim().min(1, "Service type is required"),
  reason: z.string().trim().min(3, "Please describe the reason for the visit"),
});

export const appointmentStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
  notes: z.string().trim().optional(),
});

export const medicalRecordSchema = z.object({
  petId: z.string().min(1),
  appointmentId: z.string().optional(),
  diagnosis: z.string().trim().min(2, "Diagnosis is required"),
  treatment: z.string().trim().min(2, "Treatment is required"),
  prescription: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  vaccineName: z.string().trim().optional(),
  vaccineNextDueAt: z.string().optional(),
});

export const vaccinationSchema = z.object({
  vaccineName: z.string().trim().min(2, "Vaccine name is required"),
  administeredAt: z.string().min(1, "Date given is required"),
  nextDueAt: z.string().optional(),
  notes: z.string().trim().optional(),
});

export const careScheduleSchema = z.object({
  label: z.string().trim().min(2, "Schedule label is required"),
  type: z.enum(["FEEDING", "MEDICATION", "GROOMING", "CHECKUP"]).default("FEEDING"),
  timeOfDay: z.string().trim().min(1).default("08:00"),
  repeatDays: z.string().trim().min(1).default("Daily"),
});

export const petMemberSchema = z.object({
  email: z.string().trim().email("Enter a valid family member email"),
  permission: z.enum(["VIEW", "EDIT"]).default("EDIT"),
});

export const weightRecordSchema = z.object({
  weightKg: z.coerce.number().positive("Weight must be positive"),
  recordedOn: z.string().optional(),
});

export const slotSchema = z.object({
  startTime: z.string().min(1, "Start time is required"),
  durationMinutes: z.coerce.number().int().min(15).max(120).default(30),
});

export const documentSchema = z.object({
  title: z.string().trim().min(2, "Document title is required"),
  fileUrl: z.string().trim().url("Enter a valid document URL"),
  mimeType: z.string().trim().default("application/pdf"),
});

export const shareLinkSchema = z.object({
  expiryDays: z.coerce.number().int().refine((v) => [1, 7, 30].includes(v), {
    message: "Expiry must be 1, 7, or 30 days",
  }),
});
