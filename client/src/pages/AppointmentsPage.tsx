import { useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { apiFetch } from "../lib/api";
import { Navbar } from "../components/Navbar";
import { StatusBadge } from "../components/StatusBadge";

interface ClinicOption {
  id: string;
  name: string;
  address: string;
  slots: { id: string; startTime: string; vet: { user: { name: string } } }[];
}

interface AppointmentItem {
  id: string;
  scheduledAt: string;
  serviceType: string;
  reason: string;
  status: string;
  pet: { id: string; name: string };
  vet: { user: { name: string } };
  clinic: { name: string };
}

export function AppointmentsPage() {
  const [pets, setPets] = useState<{ id: string; name: string; species: string }[]>([]);
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [petId, setPetId] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [slotId, setSlotId] = useState("");
  const [serviceType, setServiceType] = useState("Annual Wellness Exam");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [pRes, cRes, aRes] = await Promise.all([
      apiFetch<{ pets: { id: string; name: string; species: string }[] }>("/api/pets"),
      apiFetch<{ clinics: ClinicOption[] }>("/api/clinics"),
      apiFetch<{ appointments: AppointmentItem[] }>("/api/appointments"),
    ]);
    setPets(pRes.pets);
    setClinics(cRes.clinics);
    setAppointments(aRes.appointments);
    if (!petId && pRes.pets[0]) setPetId(pRes.pets[0].id);
    if (!clinicId && cRes.clinics[0]) {
      setClinicId(cRes.clinics[0].id);
      setSlotId(cRes.clinics[0].slots[0]?.id ?? "");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const selectedClinic = clinics.find((c) => c.id === clinicId) ?? clinics[0];

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ petId, slotId, serviceType, reason }),
      });
      setReason("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
      load();
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-stone-900">Appointments</h1>
        <p className="mt-1 text-sm text-stone-600">Pick an approved clinic and book a conflict-free slot.</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleBook} className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-teal-700" />
              <h2 className="font-bold text-stone-900">Book an Available Slot</h2>
            </div>
            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
            <select value={petId} onChange={(e) => setPetId(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
              {pets.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.species})</option>
              ))}
            </select>
            <select
              value={clinicId}
              onChange={(e) => {
                setClinicId(e.target.value);
                const next = clinics.find((c) => c.id === e.target.value);
                setSlotId(next?.slots[0]?.id ?? "");
              }}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={slotId} onChange={(e) => setSlotId(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
              {(selectedClinic?.slots ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {new Date(s.startTime).toLocaleString()} · {s.vet.user.name}
                </option>
              ))}
            </select>
            <select value={serviceType} onChange={(e) => setServiceType(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
              <option>Annual Wellness Exam</option>
              <option>Vaccination</option>
              <option>Dental Cleaning</option>
              <option>Sick / Injury Visit</option>
            </select>
            <textarea required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for visit" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
            <button type="submit" disabled={!slotId} className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              Book Free Slot
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
            <h2 className="font-bold text-stone-900">Your Visits</h2>
            <div className="mt-4 divide-y divide-stone-100">
              {appointments.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="font-bold text-stone-900">{a.pet.name} · <span className="text-xs font-normal text-stone-500">{a.serviceType}</span></p>
                    <p className="text-xs text-stone-600">{new Date(a.scheduledAt).toLocaleString()} · {a.vet.user.name} ({a.clinic.name})</p>
                    <p className="mt-1 text-sm text-stone-700">{a.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.status} />
                    {(a.status === "PENDING" || a.status === "CONFIRMED") && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/appointments/${a.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ status: "CANCELLED" }),
                          });
                          load();
                        }}
                        className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
