import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Camera, Copy, FilePlus2, FileText, Link2, Pencil, Printer, Scale, Syringe, Trash2, Users, X } from "lucide-react";
import { apiFetch, getLocalDateKey } from "../lib/api";
import { resizeImageToDataUrl } from "../lib/imageUtils";
import { useAuth } from "../context/AuthContext";
import { Navbar } from "../components/Navbar";
import { StatusBadge } from "../components/StatusBadge";
import { PetAvatar } from "../components/PetAvatar";

interface PetDetail {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  sex: string | null;
  birthDate: string | null;
  weightKg: number | null;
  microchipId: string | null;
  allergies: string | null;
  dietNotes: string | null;
  photoUrl: string | null;
  avatarTone: string;
  owner: { name: string; email: string; phone: string | null };
  members: { userId: string; permission: string; user: { name: string; email: string } }[];
  appointments: { id: string; scheduledAt: string; serviceType: string; status: string; vet: { user: { name: string } } }[];
  medicalRecords: { id: string; visitDate: string; diagnosis: string; treatment: string; prescription: string | null; vet: { user: { name: string } } }[];
  vaccinations: { id: string; vaccineName: string; administeredAt: string; nextDueAt: string | null }[];
  weightRecords: { id: string; weightKg: number; recordedOn: string }[];
  documents: { id: string; title: string; fileUrl: string; createdAt: string }[];
  shareLinks: { id: string; token: string; expiresAt: string; revoked: boolean }[];
}

export function PetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pet, setPet] = useState<PetDetail | null>(null);
  const [access, setAccess] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPerm, setMemberPerm] = useState("EDIT");
  const [memberError, setMemberError] = useState<string | null>(null);
  const [vacName, setVacName] = useState("");
  const [vacDate, setVacDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [vacNext, setVacNext] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [expiryDays, setExpiryDays] = useState(7);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [treatment, setTreatment] = useState("");
  const [prescription, setPrescription] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBreed, setEditBreed] = useState("");
  const [editAllergies, setEditAllergies] = useState("");
  const [editDiet, setEditDiet] = useState("");
  const [editMicrochip, setEditMicrochip] = useState("");

  async function load() {
    if (!id) return;
    const res = await apiFetch<{ pet: PetDetail; access: string }>(`/api/pets/${id}?dateKey=${getLocalDateKey()}`);
    setPet(res.pet);
    setAccess(res.access);
  }

  useEffect(() => {
    load();
  }, [id]);

  if (!pet) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="mx-auto max-w-6xl p-8 text-sm text-stone-500">Loading pet profile...</main>
      </div>
    );
  }

  const isPrimaryOwner = access === "OWNER";
  const canEdit = access === "OWNER" || access === "EDIT";

  const weightPoints = (() => {
    if (pet.weightRecords.length < 2) return "";
    const weights = pet.weightRecords.map((r) => r.weightKg);
    const min = Math.min(...weights) - 0.5;
    const max = Math.max(...weights) + 0.5;
    const span = max - min || 1;
    return pet.weightRecords
      .map((r, i) => `${(i / (pet.weightRecords.length - 1)) * 260 + 10},${70 - ((r.weightKg - min) / span) * 55}`)
      .join(" ");
  })();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <Link to="/pets" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-4">
            <PetAvatar
              name={pet.name}
              species={pet.species}
              photoUrl={pet.photoUrl}
              sizeClass="h-18 w-18"
              showAiBadge
            />
            <div>
              <h1 className="text-2xl font-bold text-stone-900">{pet.name}</h1>
              <p className="text-sm text-stone-600">
                {pet.species} {pet.breed ? `· ${pet.breed}` : ""} {pet.weightKg ? `· ${pet.weightKg} kg` : ""}
              </p>
              <p className="mt-1 text-xs text-stone-500">Allergies: {pet.allergies || "None known"}</p>
              {canEdit && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100">
                    <Camera className="h-3 w-3 text-teal-700" />
                    {pet.photoUrl ? "Change Photo" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await resizeImageToDataUrl(file);
                        await apiFetch(`/api/pets/${pet.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ photoUrl: dataUrl }),
                        });
                        load();
                      }}
                    />
                  </label>
                  {pet.photoUrl && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/pets/${pet.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ photoUrl: "" }),
                        });
                        load();
                      }}
                      className="text-[11px] font-medium text-stone-500 hover:text-rose-600 hover:underline"
                    >
                      Use AI Image
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Link
              to={`/pets/${pet.id}/vaccine-card`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <Printer className="h-3.5 w-3.5" /> Vaccine Card
            </Link>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditName(pet.name);
                  setEditBreed(pet.breed ?? "");
                  setEditAllergies(pet.allergies ?? "");
                  setEditDiet(pet.dietNotes ?? "");
                  setEditMicrochip(pet.microchipId ?? "");
                  setEditOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Pet
              </button>
            )}
            {isPrimaryOwner && (
              <button
                type="button"
                onClick={async () => {
                  if (!confirm(`Delete ${pet.name}?`)) return;
                  await apiFetch(`/api/pets/${pet.id}`, { method: "DELETE" });
                  navigate("/pets");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Pet
              </button>
            )}
          </div>
        </div>

        {editOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4 print:hidden">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch(`/api/pets/${pet.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({
                    name: editName,
                    breed: editBreed,
                    allergies: editAllergies,
                    dietNotes: editDiet,
                    microchipId: editMicrochip,
                  }),
                });
                setEditOpen(false);
                load();
              }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-stone-900">Edit {pet.name}</h2>
                <button type="button" onClick={() => setEditOpen(false)}>
                  <X className="h-5 w-5 text-stone-500" />
                </button>
              </div>
              <input required value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Name" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input value={editBreed} onChange={(e) => setEditBreed(e.target.value)} placeholder="Breed" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input value={editMicrochip} onChange={(e) => setEditMicrochip(e.target.value)} placeholder="Microchip ID" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <input value={editAllergies} onChange={(e) => setEditAllergies(e.target.value)} placeholder="Allergies" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <textarea rows={2} value={editDiet} onChange={(e) => setEditDiet(e.target.value)} placeholder="Diet & care notes" className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
              <button type="submit" className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white">
                Save Changes
              </button>
            </form>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Medical History + Vet Note Form */}
            <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-700" />
                <h2 className="font-bold text-stone-900">Medical History</h2>
              </div>

              {user?.role === "VET" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch("/api/appointments/medical-records", {
                      method: "POST",
                      body: JSON.stringify({ petId: pet.id, diagnosis, treatment, prescription }),
                    });
                    setDiagnosis("");
                    setTreatment("");
                    setPrescription("");
                    load();
                  }}
                  className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-2.5"
                >
                  <p className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                    <FilePlus2 className="h-4 w-4" /> Add Clinical Visit Note
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input required value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Diagnosis" className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs" />
                    <input required value={treatment} onChange={(e) => setTreatment(e.target.value)} placeholder="Treatment" className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs" />
                  </div>
                  <input value={prescription} onChange={(e) => setPrescription(e.target.value)} placeholder="Prescription (optional)" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs" />
                  <button type="submit" className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white">
                    Save Clinical Note
                  </button>
                </form>
              )}

              {pet.medicalRecords.length === 0 ? (
                <p className="text-sm text-stone-500">No medical records yet.</p>
              ) : (
                <div className="space-y-3 border-l-2 border-teal-100 pl-4">
                  {pet.medicalRecords.map((rec) => (
                    <div key={rec.id} className="rounded-xl bg-stone-50 p-3.5 text-sm">
                      <div className="flex justify-between">
                        <p className="font-bold text-stone-900">{rec.diagnosis}</p>
                        <span className="text-xs text-stone-500">
                          {new Date(rec.visitDate).toLocaleDateString()} · {rec.vet.user.name}
                        </span>
                      </div>
                      <p className="mt-1 text-stone-700">Treatment: {rec.treatment}</p>
                      {rec.prescription && <p className="mt-1 text-xs font-medium text-teal-800">Rx: {rec.prescription}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weight Chart */}
            <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-amber-600" />
                <h2 className="font-bold text-stone-900">Weight History</h2>
              </div>
              {pet.weightRecords.length >= 2 && (
                <div className="mt-3 rounded-xl bg-stone-50 p-3">
                  <svg viewBox="0 0 280 85" className="h-24 w-full overflow-visible">
                    <polyline fill="none" stroke="#0f766e" strokeWidth="2.5" points={weightPoints} />
                  </svg>
                  <div className="flex justify-between text-[11px] text-stone-500">
                    <span>{new Date(pet.weightRecords[0].recordedOn).toLocaleDateString()}</span>
                    <span>Latest: {pet.weightRecords[pet.weightRecords.length - 1].weightKg} kg</span>
                  </div>
                </div>
              )}
              {canEdit && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch(`/api/pets/${pet.id}/weights`, {
                      method: "POST",
                      body: JSON.stringify({ weightKg: Number(weightInput) }),
                    });
                    setWeightInput("");
                    load();
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input type="number" step="0.1" required value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder="Weight (kg)" className="flex-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs" />
                  <button type="submit" className="rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white">Log</button>
                </form>
              )}
            </div>

            <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <h2 className="font-bold text-stone-900">Appointments</h2>
              <div className="mt-3 divide-y divide-stone-100">
                {pet.appointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-semibold">{a.serviceType}</p>
                      <p className="text-xs text-stone-500">{new Date(a.scheduledAt).toLocaleString()} · {a.vet.user.name}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Syringe className="h-5 w-5 text-emerald-700" />
                <h2 className="font-bold text-stone-900">Vaccinations</h2>
              </div>
              {canEdit && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch(`/api/pets/${pet.id}/vaccinations`, {
                      method: "POST",
                      body: JSON.stringify({ vaccineName: vacName, administeredAt: vacDate, nextDueAt: vacNext || undefined }),
                    });
                    setVacName("");
                    setVacNext("");
                    load();
                  }}
                  className="mt-3 space-y-2 rounded-xl bg-stone-50 p-3"
                >
                  <input required value={vacName} onChange={(e) => setVacName(e.target.value)} placeholder="Vaccine name" className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="date" required value={vacDate} onChange={(e) => setVacDate(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs" />
                    <input type="date" value={vacNext} onChange={(e) => setVacNext(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs" />
                  </div>
                  <button type="submit" className="w-full rounded-lg bg-teal-700 py-1.5 text-xs font-semibold text-white">Add Vaccine</button>
                </form>
              )}
              <ul className="mt-3 space-y-2">
                {pet.vaccinations.map((v) => (
                  <li key={v.id} className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-stone-900">{v.vaccineName}</p>
                      <p className="text-stone-500">
                        Given {new Date(v.administeredAt).toLocaleDateString()}
                        {v.nextDueAt ? ` · Due ${new Date(v.nextDueAt).toLocaleDateString()}` : ""}
                      </p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/pets/${pet.id}/vaccinations/${v.id}`, { method: "DELETE" });
                          load();
                        }}
                        className="text-rose-600 hover:underline"
                      >
                        Del
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {user?.role === "OWNER" && (
              <>
                <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-sky-700" />
                    <h2 className="font-bold text-stone-900">Family Access</h2>
                  </div>
                  {isPrimaryOwner && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setMemberError(null);
                        try {
                          await apiFetch(`/api/pets/${pet.id}/members`, {
                            method: "POST",
                            body: JSON.stringify({ email: memberEmail, permission: memberPerm }),
                          });
                          setMemberEmail("");
                          load();
                        } catch (err) {
                          setMemberError(err instanceof Error ? err.message : "Error");
                        }
                      }}
                      className="mt-3 space-y-2"
                    >
                      {memberError && <p className="text-xs text-rose-700">{memberError}</p>}
                      <div className="flex gap-1.5">
                        <input type="email" required value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="family@pawcare.dev" className="min-w-0 flex-1 rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs" />
                        <select value={memberPerm} onChange={(e) => setMemberPerm(e.target.value)} className="rounded-xl border border-stone-300 px-2 py-1.5 text-xs">
                          <option value="EDIT">Edit</option>
                          <option value="VIEW">View</option>
                        </select>
                      </div>
                      <button type="submit" className="w-full rounded-xl bg-stone-900 py-1.5 text-xs font-semibold text-white">Share Pet</button>
                    </form>
                  )}
                  <ul className="mt-3 space-y-1.5">
                    {pet.members.map((m) => (
                      <li key={m.userId} className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-xs">
                        <span>{m.user.name} ({m.permission})</span>
                        {isPrimaryOwner && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/pets/${pet.id}/members/${m.userId}`, { method: "DELETE" });
                              load();
                            }}
                            className="text-rose-600 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs space-y-3">
                  <div className="flex items-center gap-2">
                    <Link2 className="h-5 w-5 text-emerald-700" />
                    <h2 className="font-bold text-stone-900">Documents &amp; Share Link</h2>
                  </div>
                  {canEdit && (
                    <>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await apiFetch(`/api/pets/${pet.id}/documents`, {
                            method: "POST",
                            body: JSON.stringify({ title: docTitle, fileUrl: docUrl }),
                          });
                          setDocTitle("");
                          setDocUrl("");
                          load();
                        }}
                        className="space-y-1.5"
                      >
                        <input required value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Document title" className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs" />
                        <div className="flex gap-1.5">
                          <input type="url" required value={docUrl} onChange={(e) => setDocUrl(e.target.value)} placeholder="https://..." className="min-w-0 flex-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs" />
                          <button type="submit" className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white">Add</button>
                        </div>
                      </form>
                      <div className="flex gap-2 pt-2 border-t border-stone-100">
                        <select value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} className="rounded-xl border border-stone-300 px-2 py-1.5 text-xs">
                          <option value={1}>24 hours</option>
                          <option value={7}>7 days</option>
                          <option value={30}>30 days</option>
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/pets/${pet.id}/share`, {
                              method: "POST",
                              body: JSON.stringify({ expiryDays }),
                            });
                            load();
                          }}
                          className="flex-1 rounded-xl bg-teal-700 py-1.5 text-xs font-semibold text-white"
                        >
                          Create Share Link
                        </button>
                      </div>
                    </>
                  )}
                  {pet.shareLinks.filter((l) => !l.revoked && new Date(l.expiresAt) > new Date()).map((l) => (
                    <div key={l.id} className="flex items-center justify-between rounded-xl bg-teal-50/50 px-3 py-2 text-xs">
                      <span className="font-mono truncate">/share/{l.token.slice(0, 10)}...</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/share/${l.token}`);
                            setCopiedToken(l.token);
                            setTimeout(() => setCopiedToken(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-teal-800"
                        >
                          <Copy className="h-3 w-3" /> {copiedToken === l.token ? "Copied" : "Copy"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/pets/${pet.id}/share/${l.id}/revoke`, { method: "PATCH" });
                            load();
                          }}
                          className="text-rose-600"
                        >
                          Revoke
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
