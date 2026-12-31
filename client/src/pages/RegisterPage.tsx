import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PawPrint, Stethoscope, User } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth, type AuthUser } from "../context/AuthContext";

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [role, setRole] = useState<"OWNER" | "VET">("OWNER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          role,
          clinicName: role === "VET" ? clinicName : undefined,
          clinicAddress: role === "VET" ? clinicAddress : undefined,
        }),
      });
      setSession(data.token, data.user);
      navigate(data.user.role === "OWNER" ? "/dashboard" : "/clinic");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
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

        <h1 className="mt-6 text-2xl font-bold text-stone-900">Create your account</h1>
        <p className="mt-1 text-sm text-stone-600">Join as a pet owner or a clinic veterinarian.</p>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setRole("OWNER")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold ${
              role === "OWNER" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
            }`}
          >
            <User className="h-4 w-4 text-amber-600" />
            Pet Owner
          </button>
          <button
            type="button"
            onClick={() => setRole("VET")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold ${
              role === "VET" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
            }`}
          >
            <Stethoscope className="h-4 w-4 text-teal-700" />
            Veterinarian
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={role === "VET" ? "Dr. Jordan Lee" : "Alex Rivera"}
            className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
          />
          {role === "VET" && (
            <>
              <input
                required
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="Clinic Name"
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
              />
              <input
                required
                value={clinicAddress}
                onChange={(e) => setClinicAddress(e.target.value)}
                placeholder="Clinic Address"
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
              />
            </>
          )}
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 characters)"
            className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-teal-700 to-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
