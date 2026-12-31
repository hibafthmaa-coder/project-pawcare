# PawCare — Pet Care & Veterinary Management Platform

> **Never miss a vaccine, never double-feed the dog, and never lose a vet record again.**

PawCare is a decoupled full-stack web application connecting **pet owners**, **household family members**, **veterinary clinics**, and **platform admins** in one calm, role-based workspace.

---

## Features by Role

### Pet Owners & Family Members
- **Pet Profiles & AI Fallback Avatars:** Manage multiple pets with custom photo uploads (or automatic species-matched AI portraits), calculated age, allergies, diet notes, and microchip IDs.
- **Vaccination Alerts:** Dashboard automatically surfaces **Overdue** and **Due Soon (14 days)** vaccines, plus a **Printable Vaccine Card**.
- **Shared Daily Care:** Create feeding & medication schedules and tick them off in real time—every log records *who* completed it and *when* so households never double-feed.
- **Weight Tracking:** Log weight entries and visualize trends on a chart.
- **Conflict-Free Slot Booking:** Browse **Admin-approved** clinics and book real time slots with atomic transaction locking.
- **Temporary Read-Only Share Links:** Generate 24h, 7d, or 30d share links (with instant revocation) for new vets or pet sitters—no login required.

### Veterinarians & Clinics
- **Clinic Onboarding & Approval:** New vet signups register a clinic starting in `PENDING` status until reviewed by an Admin.
- **Slot Management:** Approved clinics publish and remove unbooked time slots.
- **Clinic Queue & Patient Charts:** Confirm, start, or complete appointments and record diagnoses, treatments, and prescriptions directly into the pet's medical timeline. Access is scoped strictly to pets with appointments at that clinic.

### Platform Admin
- **Clinic Moderation:** Approve or reject pending clinics (with reviewer & timestamp audit trail).
- **User Moderation:** Block or unblock abusive accounts—blocked users are rejected at login and on every protected API request.
- **Platform Stats:** Track total users, pets, weekly appointments, and pending clinic approvals.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend (`client/`)** | React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7, Lucide Icons |
| **Backend (`server/`)** | Node.js, Express, TypeScript, Zod, Helmet, CORS, Express Rate Limit |
| **Database & ORM** | PostgreSQL (Supabase) + Prisma ORM |
| **Auth & Security** | `bcryptjs` password hashing, `jose` JWTs, server-side RBAC & ownership checks |
| **Testing** | Vitest + Supertest |
| **Deployment** | Vercel (`client/` + `server/` serverless) & Supabase PostgreSQL |

---

## Data Model

```mermaid
erDiagram
    User ||--o{ Pet : owns
    User ||--o{ PetMember : "shared access"
    Pet ||--o{ PetMember : has
    Pet ||--o{ Vaccination : receives
    Pet ||--o{ CareSchedule : has
    CareSchedule ||--o{ CareLog : logs
    Pet ||--o{ WeightRecord : tracks
    Pet ||--o{ Document : stores
    Pet ||--o{ ShareLink : generates
    Clinic ||--o{ VetProfile : employs
    Clinic ||--o{ Slot : publishes
    Slot ||--o| Appointment : "unique booking"
    Pet ||--o{ Appointment : books
    Appointment ||--o| MedicalRecord : produces
```

---

## Local Setup

### 1. Backend (`server/`)
```powershell
cd server
npm install
copy .env.example .env   # Fill in your Supabase DATABASE_URL, DIRECT_URL, and JWT_SECRET
npx prisma db push
npm run db:seed
npm run dev              # Runs on http://localhost:5000
```

### 2. Frontend (`client/`)
```powershell
cd client
npm install
npm run dev              # Runs on http://localhost:5173 (proxies /api to :5000)
```

### 3. Run Automated P0 Security & Booking Tests
```powershell
cd server
npm test
```

---

## Demo Accounts

All seeded demo accounts use the password **`pawcare123`** (also available as one-click buttons on `/login`):

| Role | Email | Notes |
| :--- | :--- | :--- |
| **Pet Owner** | `owner@pawcare.dev` | Owns Milo & Luna, manages family sharing & share links |
| **Family Member** | `family@pawcare.dev` | Shared `EDIT` access to Milo |
| **Veterinarian** | `vet@pawcare.dev` | Approved clinic (*Sunny Paws Veterinary Clinic*) |
| **Pending Vet** | `pendingvet@pawcare.dev` | Pending clinic (*Oakridge Pet Wellness*) awaiting Admin approval |
| **Admin** | `admin@pawcare.dev` | Platform moderation & clinic approvals |
