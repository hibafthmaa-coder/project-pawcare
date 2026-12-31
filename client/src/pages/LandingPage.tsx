import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  CheckCircle2,
  FileHeart,
  PawPrint,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Syringe,
} from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth, type AuthUser } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";

export function LandingPage() {
  const { user, setSession } = useAuth();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);

  async function launchDemo() {
    setDemoLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "owner@pawcare.dev", password: "pawcare123" }),
      });
      setSession(data.token, data.user);
      navigate("/dashboard");
    } catch {
      navigate("/login");
    } finally {
      setDemoLoading(false);
    }
  }
  if (user) {
    return (
      <Navigate
        to={user.role === "OWNER" ? "/dashboard" : user.role === "ADMIN" ? "/admin" : "/clinic"}
        replace
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-white/80 px-3.5 py-1 text-xs font-semibold text-teal-800 shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Connected Pet &amp; Veterinary Care
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl lg:leading-[1.1]">
                Every pet&apos;s health, visits, and care in{" "}
                <span className="bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-transparent">
                  one calm place.
                </span>
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-stone-600">
                Never miss a vaccine, never double-feed the dog, and never lose a vet record again.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={launchDemo}
                  className="rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-teal-700/20 hover:from-teal-800 hover:to-emerald-800 disabled:opacity-60"
                >
                  {demoLoading ? "Launching Demo..." : "Try Live Demo (No Sign-Up)"}
                </button>
                <Link
                  to="/register"
                  className="rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-stone-800 shadow-2xs hover:bg-stone-50"
                >
                  Create free account
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-stone-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" /> Multi-pet &amp; family sharing
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" /> Conflict-free slot booking
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" /> Read-only share links
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-stone-200/80 bg-white/90 p-6 shadow-xl shadow-stone-900/5">
                <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-14 w-14 overflow-hidden rounded-2xl border border-amber-200/80 bg-amber-50">
                      <img src="/ai-pets/dog.jpg" alt="Milo" className="h-full w-full object-cover" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-stone-900">Milo</h3>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Healthy
                        </span>
                      </div>
                      <p className="text-xs text-stone-500">Golden Retriever · 28.4 kg · Male</p>
                    </div>
                  </div>
                  <span className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
                    Next Visit: Tomorrow
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-stone-50 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                      Upcoming Vaccine
                    </p>
                    <p className="mt-1 text-sm font-semibold text-stone-900">Bordetella Booster</p>
                    <p className="mt-0.5 text-xs text-amber-700">Due in 7 days</p>
                  </div>
                  <div className="rounded-2xl bg-stone-50 p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                      Daily Care
                    </p>
                    <p className="mt-1 text-sm font-semibold text-stone-900">Morning Kibble</p>
                    <p className="mt-0.5 text-xs text-emerald-700">Done by Sam Rivera</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <FileHeart className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">Pet Profiles</h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Track breed, weight history, allergies, and shared family access.
              </p>
            </div>
            <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">Conflict-Free Slots</h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Book real clinic slots with database-enforced double-booking protection.
              </p>
            </div>
            <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Syringe className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">Vaccine Alerts</h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Automatic Overdue and Due-Soon tracking on your dashboard.
              </p>
            </div>
            <div className="card-hover rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Stethoscope className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-stone-900">Clinic &amp; Admin</h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Clinics publish slots after admin approval and log visit notes.
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-stone-200/80 bg-white/80 py-10">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-stone-900">Explore with demo accounts</p>
                <p className="mt-0.5 text-sm text-stone-600">
                  Try Owner, Family Member, Veterinarian, or Admin on the sign-in page.
                </p>
              </div>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              <PawPrint className="h-4 w-4" />
              Open Demo
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
