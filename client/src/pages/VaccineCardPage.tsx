import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer, ShieldCheck, Syringe } from "lucide-react";
import { apiFetch } from "../lib/api";
import { PetAvatar } from "../components/PetAvatar";

interface VaccineCardPet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  sex: string | null;
  birthDate: string | null;
  microchipId: string | null;
  photoUrl: string | null;
  owner: { name: string; phone: string | null };
  vaccinations: {
    id: string;
    vaccineName: string;
    administeredAt: string;
    nextDueAt: string | null;
    batchNumber?: string | null;
    notes?: string | null;
  }[];
}

export function VaccineCardPage() {
  const { id } = useParams<{ id: string }>();
  const [pet, setPet] = useState<VaccineCardPet | null>(null);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ pet: VaccineCardPet }>(`/api/pets/${id}`).then((res) => setPet(res.pet));
  }, [id]);

  if (!pet) {
    return <div className="p-8 text-sm text-stone-500">Loading vaccination card...</div>;
  }

  const now = new Date();

  return (
    <div className="min-h-screen bg-[#FBF9F6] px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Controls (hidden when printing) */}
        <div className="flex items-center justify-between print:hidden">
          <Link
            to={`/pets/${pet.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back to {pet.name}&apos;s Profile
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
          >
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>

        {/* Dedicated Vaccination Card */}
        <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-lg print:rounded-none print:border-stone-300 print:shadow-none">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-teal-700 to-emerald-700 px-6 py-5 text-white print:bg-teal-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-6 w-6 text-teal-100" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-teal-100">
                    PawCare Immunization Record
                  </p>
                  <h1 className="text-xl font-bold">Official Vaccination Card</h1>
                </div>
              </div>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                Issued {now.toLocaleDateString()}
              </span>
            </div>
          </div>

          {/* Pet Identification Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-stone-50/60 px-6 py-5">
            <div className="flex items-center gap-4">
              <PetAvatar
                name={pet.name}
                species={pet.species}
                photoUrl={pet.photoUrl}
                sizeClass="h-16 w-16"
              />
              <div>
                <h2 className="text-xl font-bold text-stone-900">{pet.name}</h2>
                <p className="text-sm text-stone-600">
                  {pet.species}
                  {pet.breed ? ` · ${pet.breed}` : ""}
                  {pet.sex ? ` · ${pet.sex}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  Owner: {pet.owner.name}
                  {pet.owner.phone ? ` (${pet.owner.phone})` : ""}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Microchip ID
              </p>
              <p className="font-mono text-sm font-semibold text-stone-900">
                {pet.microchipId || "Not recorded"}
              </p>
              {pet.birthDate && (
                <p className="mt-1 text-xs text-stone-500">
                  DOB: {new Date(pet.birthDate).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {/* Vaccination Table Only */}
          <div className="p-6">
            <div className="flex items-center gap-2 text-stone-900">
              <Syringe className="h-5 w-5 text-emerald-700" />
              <h3 className="text-base font-bold">Vaccination History</h3>
            </div>

            {pet.vaccinations.length === 0 ? (
              <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
                No vaccinations recorded for {pet.name} yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 text-xs font-semibold uppercase tracking-wider text-stone-500">
                      <th className="py-2.5 pr-4">Vaccine</th>
                      <th className="py-2.5 pr-4">Date Given</th>
                      <th className="py-2.5 pr-4">Next Due</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {pet.vaccinations.map((v) => {
                      const due = v.nextDueAt ? new Date(v.nextDueAt) : null;
                      const isOverdue = due ? due < now : false;
                      return (
                        <tr key={v.id}>
                          <td className="py-3 pr-4 font-semibold text-stone-900">
                            {v.vaccineName}
                          </td>
                          <td className="py-3 pr-4 text-stone-700">
                            {new Date(v.administeredAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 pr-4 text-stone-700">
                            {due ? due.toLocaleDateString() : "—"}
                          </td>
                          <td className="py-3 pr-4">
                            {!due ? (
                              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                                Recorded
                              </span>
                            ) : isOverdue ? (
                              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                Overdue
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                Current
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-xs text-stone-500">{v.notes || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
