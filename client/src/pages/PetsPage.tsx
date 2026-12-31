import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, ChevronRight, PawPrint, Plus, X } from "lucide-react";
import { apiFetch } from "../lib/api";
import { resizeImageToDataUrl } from "../lib/imageUtils";
import { useAuth } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";
import { PetAvatar } from "../components/PetAvatar";

interface PetSummary {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  photoUrl: string | null;
  ownerId: string;
  owner: { name: string };
  _count: { appointments: number; medicalRecords: number; vaccinations: number };
}

export function PetsPage() {
  const { user } = useAuth();
  const [pets, setPets] = useState<PetSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [species, setSpecies] = useState("Dog");
  const [breed, setBreed] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>("");

  async function load() {
    const res = await apiFetch<{ pets: PetSummary[] }>("/api/pets");
    setPets(res.pets);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await resizeImageToDataUrl(file);
    setPhotoUrl(dataUrl);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/api/pets", {
      method: "POST",
      body: JSON.stringify({
        name,
        species,
        breed,
        weightKg: weightKg ? Number(weightKg) : undefined,
        photoUrl: photoUrl || undefined,
      }),
    });
    setName("");
    setBreed("");
    setWeightKg("");
    setPhotoUrl("");
    setOpen(false);
    load();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              {user?.role === "OWNER" ? "My Pets" : "Clinic Patients"}
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              {user?.role === "OWNER"
                ? "Your pets and any pets shared with you by family members."
                : "Patients with appointments at your clinic."}
            </p>
          </div>
          {user?.role === "OWNER" && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Add Pet
            </button>
          )}
        </div>

        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
            <form onSubmit={handleAdd} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-stone-900">Add a New Pet</h2>
                <button type="button" onClick={() => setOpen(false)}>
                  <X className="h-5 w-5 text-stone-500" />
                </button>
              </div>

              {/* Photo Upload + AI Preview */}
              <div className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-stone-50 p-3">
                <PetAvatar
                  name={name || "Pet"}
                  species={species}
                  photoUrl={photoUrl || null}
                  sizeClass="h-16 w-16"
                  showAiBadge
                />
                <div className="flex-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100">
                    <Camera className="h-3.5 w-3.5 text-teal-700" />
                    Upload Photo
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {photoUrl ? (
                      <button type="button" onClick={() => setPhotoUrl("")} className="text-rose-600 hover:underline">
                        Remove photo (use AI portrait)
                      </button>
                    ) : (
                      "Optional — uses AI portrait if skipped"
                    )}
                  </p>
                </div>
              </div>

              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Pet Name" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <select value={species} onChange={(e) => setSpecies(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Rabbit">Rabbit</option>
                <option value="Bird">Bird</option>
              </select>
              <input value={breed} onChange={(e) => setBreed(e.target.value)} placeholder="Breed (optional)" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="Weight kg (optional)" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white">
                Save Pet
              </button>
            </form>
          </div>
        )}

        {pets.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center">
            <PawPrint className="mx-auto h-10 w-10 text-stone-400" />
            <p className="mt-3 text-sm text-stone-600">No pets found.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pets.map((pet) => (
              <Link
                key={pet.id}
                to={`/pets/${pet.id}`}
                className="card-hover group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs hover:border-teal-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <PetAvatar
                      name={pet.name}
                      species={pet.species}
                      photoUrl={pet.photoUrl}
                      sizeClass="h-14 w-14"
                      showAiBadge
                    />
                    <div>
                      <h2 className="font-bold text-stone-900 group-hover:text-teal-800">{pet.name}</h2>
                      <p className="text-xs text-stone-500">
                        {pet.species} {pet.breed ? `· ${pet.breed}` : ""}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-stone-400" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-2.5 text-center text-xs">
                  <div><p className="font-bold">{pet._count.appointments}</p><p className="text-stone-500">Visits</p></div>
                  <div><p className="font-bold">{pet._count.medicalRecords}</p><p className="text-stone-500">Records</p></div>
                  <div><p className="font-bold">{pet._count.vaccinations}</p><p className="text-stone-500">Vaccines</p></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
