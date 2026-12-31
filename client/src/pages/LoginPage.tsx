import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PawPrint, ShieldCheck, Stethoscope, User, Users } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth, type AuthUser } from "../context/AuthContext";

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      setSession(data.token, data.user);
      navigate(
        data.user.role === "OWNER" ? "/dashboard" : data.user.role === "ADMIN" ? "/admin" : "/clinic"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-stone-200/80 bg-white/95 p-8 shadow-xl shadow-stone-900/5">
        <Link to="/" className="inline-flex items-center gap-2.5 font-semibold text-stone-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-sm">
            <PawPrint className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold tracking-tight">
            Paw<span className="text-teal-700">Care</span>
          </span>
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-stone-900">Welcome back</h1>
        <p className="mt-1 text-sm text-stone-600">Sign in to your owner, clinic, or admin account.</p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitLogin(email, password);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-stone-200/80 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Instant Demo Login
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("owner@pawcare.dev", "pawcare123")}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-teal-50/60"
            >
              <User className="h-3.5 w-3.5 text-amber-600" />
              Pet Owner
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("family@pawcare.dev", "pawcare123")}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-teal-50/60"
            >
              <Users className="h-3.5 w-3.5 text-sky-600" />
              Family Member
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("vet@pawcare.dev", "pawcare123")}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-teal-50/60"
            >
              <Stethoscope className="h-3.5 w-3.5 text-teal-700" />
              Veterinarian
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("admin@pawcare.dev", "pawcare123")}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-teal-50/60"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-stone-600">
          New to PawCare?{" "}
          <Link to="/register" className="font-semibold text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
