import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FileText, PawPrint, ShieldAlert, Syringe } from "lucide-react";
import { apiFetch } from "../lib/api";
import { PetAvatar } from "../components/PetAvatar";

interface SharedData {
  expiresAt: string;
  pet: {
    name: string;
    species: string;
    breed: string | null;
    weightKg: number | null;
    allergies: string | null;
    photoUrl: string | null;
    avatarTone: string;
    vaccinations: { id: string; vaccineName: string; administeredAt: string; nextDueAt: string | null }[];
    medicalRecords: { id: string; visitDate: string; diagnosis: string; treatment: string; prescription: string | null; vet: { user: { name: string } } }[];
    documents: { id: string; title: string; fileUrl: string }[];
  };
}

export function SharePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<SharedData>(`/api/share/${token}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Link unavailable"));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-4 text-xl font-bold text-stone-900">Share link unavailable</h1>
          <p className="mt-2 text-sm text-stone-600">{error}</p>
          <Link to="/" className="mt-6 inline-block rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white">
            Go to PawCare
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-sm text-stone-500">Loading shared record...</div>;
  }

  const { pet } = data;
  return (
    <div className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-stone-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <PawPrint className="h-4 w-4" />
            </span>
            PawCare Shared Record
          </Link>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            Read-only · Expires {new Date(data.expiresAt).toLocaleDateString()}
          </span>
        </div>

        <div className="flex items-center gap-4 rounded-3xl border border-stone-200 bg-white p-6">
          <PetAvatar
            name={pet.name}
            species={pet.species}
            photoUrl={pet.photoUrl}
            sizeClass="h-16 w-16"
            showAiBadge
          />
          <div>
            <h1 className="text-2xl font-bold text-stone-900">{pet.name}</h1>
            <p className="text-sm text-stone-600">{pet.species} {pet.breed ? `· ${pet.breed}` : ""}</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <div className="flex items-center gap-2"><Syringe className="h-5 w-5 text-emerald-700" /><h2 className="font-bold">Vaccinations</h2></div>
            <ul className="mt-3 space-y-2 text-sm">
              {pet.vaccinations.map((v) => (
                <li key={v.id} className="rounded-xl bg-stone-50 p-3">
                  <p className="font-semibold">{v.vaccineName}</p>
                  <p className="text-xs text-stone-500">Given {new Date(v.administeredAt).toLocaleDateString()}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <div className="flex items-center gap-2"><FileText className="h-5 w-5 text-teal-700" /><h2 className="font-bold">Documents</h2></div>
            <ul className="mt-3 space-y-2 text-sm">
              {pet.documents.map((d) => (
                <li key={d.id} className="rounded-xl bg-stone-50 p-3">
                  <a href={d.fileUrl} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 hover:underline">{d.title}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
