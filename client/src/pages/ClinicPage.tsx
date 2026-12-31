import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Clock, Plus, Stethoscope, Trash2 } from "lucide-react";
import { apiFetch } from "../lib/api";
import { Navbar } from "../components/Navbar";
import { StatusBadge } from "../components/StatusBadge";

interface ClinicInfo {
  id: string;
  name: string;
  status: string;
  slots: { id: string; startTime: string; isBooked: boolean }[];
}

interface ClinicAppointment {
  id: string;
  scheduledAt: string;
  serviceType: string;
  reason: string;
  status: string;
  pet: { id: string; name: string; species: string };
  owner: { name: string; phone: string | null };
}

export function ClinicPage() {
  const [clinic, setClinic] = useState<ClinicInfo | null>(null);
  const [appointments, setAppointments] = useState<ClinicAppointment[]>([]);
  const [startTime, setStartTime] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    d.setHours(11, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });

  async function load() {
    const [cRes, aRes] = await Promise.all([
      apiFetch<{ clinic: ClinicInfo }>("/api/clinic/me"),
      apiFetch<{ appointments: ClinicAppointment[] }>("/api/appointments"),
    ]);
    setClinic(cRes.clinic);
    setAppointments(aRes.appointments);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: string) {
    await apiFetch(`/api/appointments/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-stone-900 to-teal-900 p-6 text-white shadow-md">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs">
              <Stethoscope className="h-3.5 w-3.5 text-teal-300" /> {clinic?.name ?? "Clinic"}
            </span>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Clinic Queue</h1>
          </div>
          <Link to="/pets" className="rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold">
            Browse Clinic Patients
          </Link>
        </div>

        {clinic && clinic.status !== "APPROVED" && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
            <AlertCircle className="h-5 w-5 text-amber-700" />
            <div>
              <p className="font-bold">Clinic Status: {clinic.status}</p>
              <p className="text-sm text-amber-800">
                An administrator must approve your clinic before you can publish slots or appear to owners.
              </p>
            </div>
          </div>
        )}

        {clinic && clinic.status === "APPROVED" && (
          <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-teal-700" />
              <h2 className="font-bold text-stone-900">Publish Bookable Slots</h2>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch("/api/slots", {
                  method: "POST",
                  body: JSON.stringify({ startTime, durationMinutes: 30 }),
                });
                load();
              }}
              className="mt-4 flex flex-wrap gap-3"
            >
              <input type="datetime-local" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-xl border border-stone-300 px-3 py-2 text-xs" />
              <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
                <Plus className="h-3.5 w-3.5" /> Add Slot
              </button>
            </form>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {clinic.slots.map((s) => (
                <div key={s.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${s.isBooked ? "bg-teal-50 border-teal-200" : "bg-stone-50 border-stone-200"}`}>
                  <div>
                    <p className="font-semibold">{new Date(s.startTime).toLocaleString()}</p>
                    <p className="text-[10px] text-stone-500">{s.isBooked ? "Booked" : "Available"}</p>
                  </div>
                  {!s.isBooked && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/slots/${s.id}`, { method: "DELETE" });
                        load();
                      }}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
          <h2 className="font-bold text-stone-900">Appointment Schedule</h2>
          <div className="mt-4 divide-y divide-stone-100">
            {appointments.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Link to={`/pets/${a.pet.id}`} className="font-bold text-stone-900 hover:text-teal-700">
                      {a.pet.name}
                    </Link>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="text-xs text-stone-600">
                    {new Date(a.scheduledAt).toLocaleString()} · {a.serviceType} · Owner: {a.owner.name}
                  </p>
                  <p className="mt-1 text-sm text-stone-700">{a.reason}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/pets/${a.pet.id}`} className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold">
                    Open Chart
                  </Link>
                  {a.status === "PENDING" && (
                    <button type="button" onClick={() => updateStatus(a.id, "CONFIRMED")} className="rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white">
                      Confirm
                    </button>
                  )}
                  {(a.status === "CONFIRMED" || a.status === "IN_PROGRESS") && (
                    <button type="button" onClick={() => updateStatus(a.id, "COMPLETED")} className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white">
                      Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
