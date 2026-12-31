import {
  PrismaClient,
  UserRole,
  ClinicStatus,
  AppointmentStatus,
  CareCategory,
  MemberPermission,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("pawcare123", 10);

  // 1. Admin (seed-only per AUTH-5)
  const admin = await prisma.user.upsert({
    where: { email: "admin@pawcare.dev" },
    update: {},
    create: {
      email: "admin@pawcare.dev",
      passwordHash,
      name: "Hiba Fathima (Admin)",
      role: UserRole.ADMIN,
    },
  });

  // 2. Approved Clinic
  const clinic = await prisma.clinic.upsert({
    where: { id: "clinic-sunny-paws" },
    update: { status: ClinicStatus.APPROVED },
    create: {
      id: "clinic-sunny-paws",
      name: "Sunny Paws Veterinary Clinic",
      address: "420 Oakwood Ave, Suite 100",
      phone: "(555) 234-8910",
      email: "hello@sunnypaws.vet",
      openingHours: "Mon-Sat 8:00 AM - 6:00 PM",
      status: ClinicStatus.APPROVED,
      reviewedById: admin.id,
      reviewedAt: new Date(),
    },
  });

  // Pending Clinic for Admin review demo
  const pendingClinic = await prisma.clinic.upsert({
    where: { id: "clinic-oakridge" },
    update: {},
    create: {
      id: "clinic-oakridge",
      name: "Oakridge Pet Wellness",
      address: "88 Elm Street, Unit B",
      phone: "(555) 491-2200",
      email: "care@oakridgepet.vet",
      openingHours: "Mon-Fri 9:00 AM - 5:00 PM",
      status: ClinicStatus.PENDING,
    },
  });

  // 3. Vets
  const vetUser = await prisma.user.upsert({
    where: { email: "vet@pawcare.dev" },
    update: {},
    create: {
      email: "vet@pawcare.dev",
      passwordHash,
      name: "Dr. Maya Lin",
      phone: "(555) 310-4411",
      role: UserRole.VET,
    },
  });

  const vetUser2 = await prisma.user.upsert({
    where: { email: "dr.marcus@pawcare.dev" },
    update: {},
    create: {
      email: "dr.marcus@pawcare.dev",
      passwordHash,
      name: "Dr. Marcus Reid",
      phone: "(555) 310-4422",
      role: UserRole.VET,
    },
  });

  const pendingVetUser = await prisma.user.upsert({
    where: { email: "pendingvet@pawcare.dev" },
    update: {},
    create: {
      email: "pendingvet@pawcare.dev",
      passwordHash,
      name: "Dr. Elena Vance",
      phone: "(555) 491-2201",
      role: UserRole.VET,
    },
  });

  const vetProfile = await prisma.vetProfile.upsert({
    where: { userId: vetUser.id },
    update: {},
    create: {
      userId: vetUser.id,
      clinicId: clinic.id,
      specialty: "Small Animal Medicine & Surgery",
      licenseNumber: "VET-88412",
      bio: "10+ years caring for dogs, cats, and pocket pets with gentle fear-free handling.",
    },
  });

  const vetProfile2 = await prisma.vetProfile.upsert({
    where: { userId: vetUser2.id },
    update: {},
    create: {
      userId: vetUser2.id,
      clinicId: clinic.id,
      specialty: "Preventive Care & Dentistry",
      licenseNumber: "VET-90215",
      bio: "Focused on preventive wellness, nutrition, and dental health.",
    },
  });

  await prisma.vetProfile.upsert({
    where: { userId: pendingVetUser.id },
    update: {},
    create: {
      userId: pendingVetUser.id,
      clinicId: pendingClinic.id,
      specialty: "Exotic & Feline Care",
      licenseNumber: "VET-94102",
    },
  });

  // 4. Owners (Primary + Family Member)
  const owner = await prisma.user.upsert({
    where: { email: "owner@pawcare.dev" },
    update: {},
    create: {
      email: "owner@pawcare.dev",
      passwordHash,
      name: "Alex Rivera",
      phone: "(555) 782-1904",
      role: UserRole.OWNER,
    },
  });

  const familyMember = await prisma.user.upsert({
    where: { email: "family@pawcare.dev" },
    update: {},
    create: {
      email: "family@pawcare.dev",
      passwordHash,
      name: "Sam Rivera",
      phone: "(555) 782-1909",
      role: UserRole.OWNER,
    },
  });

  // 5. Pets, Slots, Appointments, Care Schedules, Weights, Docs
  const existingPets = await prisma.pet.findMany({ where: { ownerId: owner.id } });
  if (existingPets.length === 0) {
    const milo = await prisma.pet.create({
      data: {
        ownerId: owner.id,
        name: "Milo",
        species: "Dog",
        breed: "Golden Retriever",
        sex: "Male",
        birthDate: new Date("2022-04-14"),
        weightKg: 28.4,
        microchipId: "985-1120-4481-002",
        allergies: "Chicken protein sensitivity",
        dietNotes: "2 cups salmon & rice kibble twice daily",
        avatarTone: "amber",
      },
    });

    const luna = await prisma.pet.create({
      data: {
        ownerId: owner.id,
        name: "Luna",
        species: "Cat",
        breed: "British Shorthair",
        sex: "Female",
        birthDate: new Date("2023-09-02"),
        weightKg: 4.3,
        microchipId: "985-1120-4481-089",
        allergies: "None known",
        dietNotes: "Wet food morning/evening + dental treats",
        avatarTone: "teal",
      },
    });

    // Share Milo with Sam Rivera
    await prisma.petMember.create({
      data: {
        petId: milo.id,
        userId: familyMember.id,
        permission: MemberPermission.EDIT,
      },
    });

    // Weight History for Milo
    const now = new Date();
    await prisma.weightRecord.createMany({
      data: [
        { petId: milo.id, weightKg: 26.8, recordedOn: new Date(now.getTime() - 90 * 86400000) },
        { petId: milo.id, weightKg: 27.5, recordedOn: new Date(now.getTime() - 60 * 86400000) },
        { petId: milo.id, weightKg: 28.1, recordedOn: new Date(now.getTime() - 30 * 86400000) },
        { petId: milo.id, weightKg: 28.4, recordedOn: now },
        { petId: luna.id, weightKg: 4.1, recordedOn: new Date(now.getTime() - 45 * 86400000) },
        { petId: luna.id, weightKg: 4.3, recordedOn: now },
      ],
    });

    // Daily Care Schedules + Today's log
    const breakfast = await prisma.careSchedule.create({
      data: {
        petId: milo.id,
        label: "Morning Kibble (2 cups)",
        type: CareCategory.FEEDING,
        timeOfDay: "08:00",
        repeatDays: "Daily",
      },
    });
    await prisma.careSchedule.create({
      data: {
        petId: milo.id,
        label: "Joint Supplement Chew",
        type: CareCategory.MEDICATION,
        timeOfDay: "19:00",
        repeatDays: "Daily",
      },
    });
    await prisma.careSchedule.create({
      data: {
        petId: luna.id,
        label: "Wet Food Pouch",
        type: CareCategory.FEEDING,
        timeOfDay: "08:30",
        repeatDays: "Daily",
      },
    });

    const todayKey = now.toISOString().slice(0, 10);
    await prisma.careLog.create({
      data: {
        scheduleId: breakfast.id,
        doneById: familyMember.id,
        dateKey: todayKey,
      },
    });

    // Create Slots for Sunny Paws (next 4 days)
    const slotDates: Date[] = [];
    for (let d = 1; d <= 4; d++) {
      const morning = new Date(now.getTime() + d * 86400000);
      morning.setHours(10, 0, 0, 0);
      const afternoon = new Date(now.getTime() + d * 86400000);
      afternoon.setHours(14, 30, 0, 0);
      slotDates.push(morning, afternoon);
    }

    const createdSlots = [];
    for (let i = 0; i < slotDates.length; i++) {
      const start = slotDates[i];
      const end = new Date(start.getTime() + 30 * 60000);
      const slot = await prisma.slot.create({
        data: {
          clinicId: clinic.id,
          vetId: i % 2 === 0 ? vetProfile.id : vetProfile2.id,
          startTime: start,
          endTime: end,
          isBooked: i === 0,
        },
      });
      createdSlots.push(slot);
    }

    const lastMonth = new Date(now.getTime() - 32 * 86400000);
    lastMonth.setHours(11, 0, 0, 0);

    const pastAppt = await prisma.appointment.create({
      data: {
        petId: milo.id,
        ownerId: owner.id,
        vetId: vetProfile.id,
        clinicId: clinic.id,
        scheduledAt: lastMonth,
        serviceType: "Annual Wellness Exam",
        reason: "Routine yearly checkup and booster shots",
        status: AppointmentStatus.COMPLETED,
        notes: "Healthy weight and coat. Heart/lungs clear.",
      },
    });

    await prisma.appointment.create({
      data: {
        petId: milo.id,
        ownerId: owner.id,
        vetId: createdSlots[0].vetId,
        clinicId: clinic.id,
        slotId: createdSlots[0].id,
        scheduledAt: createdSlots[0].startTime,
        serviceType: "Dental Cleaning",
        reason: "Mild tartar buildup noted on previous visit",
        status: AppointmentStatus.CONFIRMED,
      },
    });

    await prisma.medicalRecord.create({
      data: {
        petId: milo.id,
        vetId: vetProfile.id,
        appointmentId: pastAppt.id,
        visitDate: lastMonth,
        diagnosis: "Healthy adult dog — mild seasonal ear itch",
        treatment: "Ear canal cleaning and topical soothing drops",
        prescription: "OtiCalm Drops — 3 drops per ear once daily for 7 days",
        notes: "Recheck if head shaking persists beyond 1 week.",
      },
    });

    // Vaccinations: 1 overdue, 1 due soon (<=14 days), 1 up to date
    await prisma.vaccination.createMany({
      data: [
        {
          petId: milo.id,
          vetId: vetProfile.id,
          vaccineName: "Rabies (3-Year)",
          administeredAt: lastMonth,
          nextDueAt: new Date(now.getTime() + 365 * 86400000),
          batchNumber: "RB-2026-441",
        },
        {
          petId: milo.id,
          vetId: vetProfile.id,
          vaccineName: "Bordetella",
          administeredAt: new Date(now.getTime() - 175 * 86400000),
          nextDueAt: new Date(now.getTime() + 7 * 86400000),
          batchNumber: "BD-2026-119",
          notes: "Due soon for daycare renewal",
        },
        {
          petId: luna.id,
          vetId: vetProfile.id,
          vaccineName: "FVRCP Booster",
          administeredAt: new Date(now.getTime() - 380 * 86400000),
          nextDueAt: new Date(now.getTime() - 5 * 86400000),
          batchNumber: "FV-2025-882",
          notes: "Overdue — please book a slot",
        },
      ],
    });

    await prisma.careReminder.createMany({
      data: [
        {
          petId: milo.id,
          title: "Monthly heartworm chewable",
          category: CareCategory.MEDICATION,
          dueDate: new Date(now.getTime() + 2 * 86400000),
          notes: "Give with evening meal",
        },
      ],
    });

    await prisma.document.create({
      data: {
        petId: milo.id,
        title: "2026 Microchip Registration Certificate",
        fileUrl: "https://example.com/milo-microchip-cert.pdf",
        mimeType: "application/pdf",
        uploadedById: owner.id,
      },
    });
  }

  console.log("PawCare PRD seed complete.");
  console.log("Admin:       admin@pawcare.dev / pawcare123");
  console.log("Owner:       owner@pawcare.dev / pawcare123");
  console.log("Family:      family@pawcare.dev / pawcare123");
  console.log("Vet:         vet@pawcare.dev / pawcare123");
  console.log("Pending Vet: pendingvet@pawcare.dev / pawcare123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
