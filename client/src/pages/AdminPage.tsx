import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";

interface AdminOverview {
  stats: { totalUsers: number; totalPets: number; weeklyAppointments: number; pendingClinics: number };
  clinics: { id: string; name: string; address: string; email: string; status: string; reviewedBy: { name: string } | null; reviewedAt: string | null }[];
  users: { id: string; name: string; email: string; role: string; isBlocked: boolean }[];
}

export function AdminPage() {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);

  async function load() {
    const res = await apiFetch<AdminOverview>("/api/admin/overview");
    setData(res);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-stone-900 to-teal-950 p-6 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-300" /> Platform Governance
          </span>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Admin Panel</h1>
        </div>

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-stone-500">Users</p>
                <p className="mt-1 text-2xl font-bold">{data.stats.totalUsers}</p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-stone-500">Pets</p>
                <p className="mt-1 text-2xl font-bold">{data.stats.totalPets}</p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-stone-500">Appts (7d)</p>
                <p className="mt-1 text-2xl font-bold">{data.stats.weeklyAppointments}</p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-stone-500">Pending Clinics</p>
                <p className="mt-1 text-2xl font-bold">{data.stats.pendingClinics}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <h2 className="font-bold text-stone-900">Veterinary Clinics</h2>
              <div className="mt-4 divide-y divide-stone-100">
                {data.clinics.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="font-bold text-stone-900">
                        {c.name}{" "}
                        <span className="ml-2 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold">
                          {c.status}
                        </span>
                      </p>
                      <p className="text-xs text-stone-500">{c.address} · {c.email}</p>
                    </div>
                    {c.status === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/clinics/${c.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ status: "APPROVED" }),
                            });
                            load();
                          }}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/clinics/${c.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ status: "REJECTED" }),
                            });
                            load();
                          }}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <h2 className="font-bold text-stone-900">Users Moderation</h2>
              <div className="mt-4 divide-y divide-stone-100">
                {data.users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-stone-900">
                        {u.name} <span className="text-xs text-stone-500">({u.role})</span>
                      </p>
                      <p className="text-xs text-stone-500">{u.email}</p>
                    </div>
                    {u.id !== currentUser?.userId && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/users/${u.id}/block`, {
                            method: "PATCH",
                            body: JSON.stringify({ isBlocked: !u.isBlocked }),
                          });
                          load();
                        }}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          u.isBlocked ? "bg-teal-700 text-white" : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {u.isBlocked ? "Unblock" : "Block"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
