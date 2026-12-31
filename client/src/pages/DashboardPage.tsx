import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, Calendar, CheckCircle2, Circle, Clock, PawPrint, Plus, Sparkles } from "lucide-react";
import { apiFetch, getLocalDateKey } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";
import { StatusBadge } from "../components/StatusBadge";
import { PetAvatar } from "../components/PetAvatar";

interface DashboardData {
  pets: { id: string; name: string; species: string; breed: string | null; weightKg: number | null; photoUrl: string | null; avatarTone: string }[];
  appointments: { id: string; scheduledAt: string; serviceType: string; status: string; pet: { id: string; name: string }; vet: { user: { name: string } } }[];
  schedules: {
    id: string;
    label: string;
    type: string;
    timeOfDay: string;
    pet: { id: string; name: string };
    logs: { doneAt: string; doneBy: { name: string } }[];
  }[];
  overdueVaccines: { id: string; vaccineName: string; nextDueAt: string; pet: { id: string; name: string } }[];
  dueSoonVaccines: { id: string; vaccineName: string; nextDueAt: string; pet: { id: string; name: string } }[];
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [label, setLabel] = useState("");
  const [petId, setPetId] = useState("");
  const [type, setType] = useState("FEEDING");
  const [timeOfDay, setTimeOfDay] = useState("08:00");

  async function load() {
    const res = await apiFetch<DashboardData>(`/api/dashboard?dateKey=${getLocalDateKey()}`);
    setData(res);
    if (!petId && res.pets[0]) setPetId(res.pets[0].id);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleSchedule(scheduleId: string) {
    await apiFetch(`/api/schedules/${scheduleId}/logs`, {
      method: "POST",
      body: JSON.stringify({ dateKey: getLocalDateKey() }),
    });
    load();
  }

  async function addSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!petId) return;
    await apiFetch(`/api/pets/${petId}/schedules`, {
      method: "POST",
      body: JSON.stringify({ label, type, timeOfDay, repeatDays: "Daily" }),
    });
    setLabel("");
    setShowScheduleForm(false);
    load();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-teal-200/60 bg-gradient-to-r from-teal-700 to-emerald-700 p-6 text-white shadow-md sm:p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-teal-50">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Pet Owner Hub
            </span>
            <h1 className="mt-2.5 text-2xl font-bold sm:text-3xl">
              Welcome back, {user?.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-teal-100">
              Health alerts, daily feeding logs, and upcoming clinic visits in one view.
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/appointments" className="rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25">
              Book Slot
            </Link>
            <Link to="/pets" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-teal-800">
              Manage Pets
            </Link>
          </div>
        </div>

        {!data ? (
          <p className="mt-8 text-sm text-stone-500">Loading dashboard...</p>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-stone-600">Accessible Pets</span>
                  <PawPrint className="h-5 w-5 text-amber-600" />
                </div>
                <p className="mt-2 text-3xl font-bold text-stone-900">{data.pets.length}</p>
              </div>
              <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-stone-600">Upcoming Visits</span>
                  <Calendar className="h-5 w-5 text-teal-700" />
                </div>
                <p className="mt-2 text-3xl font-bold text-stone-900">{data.appointments.length}</p>
              </div>
              <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-stone-600">Vaccine Alerts</span>
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                </div>
                <p className="mt-2 text-3xl font-bold text-stone-900">
                  {data.overdueVaccines.length + data.dueSoonVaccines.length}
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                {(data.overdueVaccines.length > 0 || data.dueSoonVaccines.length > 0) && (
                  <div className="rounded-2xl border border-amber-200/80 bg-white p-6 shadow-xs">
                    <h2 className="text-base font-bold text-stone-900">Vaccination Alerts</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase text-rose-700">
                          Overdue ({data.overdueVaccines.length})
                        </p>
                        <ul className="mt-2 space-y-2">
                          {data.overdueVaccines.map((v) => (
                            <li key={v.id} className="rounded-xl bg-rose-50 px-3 py-2 text-xs">
                              <Link to={`/pets/${v.pet.id}`} className="font-bold text-rose-900 hover:underline">
                                {v.pet.name} — {v.vaccineName}
                              </Link>
                              <p className="text-rose-700">Was due {new Date(v.nextDueAt).toLocaleDateString()}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase text-amber-700">
                          Due Soon · 14d ({data.dueSoonVaccines.length})
                        </p>
                        <ul className="mt-2 space-y-2">
                          {data.dueSoonVaccines.map((v) => (
                            <li key={v.id} className="rounded-xl bg-amber-50 px-3 py-2 text-xs">
                              <Link to={`/pets/${v.pet.id}`} className="font-bold text-amber-900 hover:underline">
                                {v.pet.name} — {v.vaccineName}
                              </Link>
                              <p className="text-amber-800">Due {new Date(v.nextDueAt).toLocaleDateString()}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-stone-900">Upcoming Appointments</h2>
                    <Link to="/appointments" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline">
                      View all <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  {data.appointments.length === 0 ? (
                    <p className="mt-4 text-sm text-stone-500">No upcoming visits scheduled.</p>
                  ) : (
                    <div className="mt-4 divide-y divide-stone-100">
                      {data.appointments.map((appt) => (
                        <div key={appt.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                          <div>
                            <p className="font-semibold text-stone-900">
                              {appt.pet.name} · <span className="text-xs text-stone-500">{appt.serviceType}</span>
                            </p>
                            <p className="text-xs text-stone-600">
                              {new Date(appt.scheduledAt).toLocaleString()} · {appt.vet.user.name}
                            </p>
                          </div>
                          <StatusBadge status={appt.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
                  <h2 className="text-base font-bold text-stone-900">Your Pets</h2>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                    {data.pets.map((pet) => (
                      <Link
                        key={pet.id}
                        to={`/pets/${pet.id}`}
                        className="card-hover flex items-center gap-3.5 rounded-2xl border border-stone-200/80 bg-stone-50/40 p-4 hover:border-teal-300"
                      >
                        <PetAvatar
                          name={pet.name}
                          species={pet.species}
                          photoUrl={pet.photoUrl}
                          sizeClass="h-12 w-12"
                          showAiBadge
                        />
                        <div>
                          <p className="font-bold text-stone-900">{pet.name}</p>
                          <p className="text-xs text-stone-500">
                            {pet.species} {pet.breed ? `· ${pet.breed}` : ""}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Today's Daily Care */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs h-fit">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-stone-900">Today&apos;s Daily Care</h2>
                    <p className="text-xs text-stone-500">Shared feeding &amp; medicine status</p>
                  </div>
                  {data.pets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowScheduleForm((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  )}
                </div>

                {showScheduleForm && (
                  <form onSubmit={addSchedule} className="mt-3 space-y-2 rounded-xl bg-stone-50 p-3">
                    <input
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Label (e.g., Evening Kibble)"
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <select value={petId} onChange={(e) => setPetId(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs">
                        {data.pets.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs">
                        <option value="FEEDING">Feeding</option>
                        <option value="MEDICATION">Medication</option>
                      </select>
                      <input type="time" value={timeOfDay} onChange={(e) => setTimeOfDay(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs" />
                    </div>
                    <button type="submit" className="w-full rounded-lg bg-teal-700 py-1.5 text-xs font-semibold text-white">
                      Save Schedule
                    </button>
                  </form>
                )}

                <ul className="mt-4 space-y-2.5">
                  {data.schedules.map((s) => {
                    const log = s.logs[0];
                    return (
                      <li
                        key={s.id}
                        className={`rounded-xl border px-3.5 py-2.5 ${log ? "border-emerald-200 bg-emerald-50/50" : "border-stone-200 bg-stone-50/60"}`}
                      >
                        <button type="button" onClick={() => toggleSchedule(s.id)} className="flex w-full items-start gap-3 text-left">
                          {log ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" /> : <Circle className="mt-0.5 h-5 w-5 text-stone-400" />}
                          <div className="flex-1">
                            <div className="flex justify-between">
                              <span className={`text-sm font-semibold ${log ? "line-through text-stone-500" : "text-stone-900"}`}>{s.label}</span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                                <Clock className="h-3 w-3" /> {s.timeOfDay}
                              </span>
                            </div>
                            <p className="text-xs text-stone-500">{s.pet.name} · {s.type}</p>
                            {log && (
                              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                                Done by {log.doneBy.name} at {new Date(log.doneAt).toLocaleTimeString(undefined, { timeStyle: "short" })}
                              </p>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
