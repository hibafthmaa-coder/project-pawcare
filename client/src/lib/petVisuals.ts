export function getSpeciesEmoji(species: string): string {
  const s = species.toLowerCase();
  if (s.includes("dog")) return "🐶";
  if (s.includes("cat")) return "🐱";
  if (s.includes("rabbit") || s.includes("bunny")) return "🐰";
  if (s.includes("bird")) return "🐦";
  return "🐾";
}

export const PET_TONE_CLASSES: Record<string, string> = {
  amber: "bg-gradient-to-br from-amber-100 to-orange-100 text-amber-800 ring-1 ring-amber-200/80",
  teal: "bg-gradient-to-br from-teal-100 to-emerald-100 text-teal-800 ring-1 ring-teal-200/80",
  rose: "bg-gradient-to-br from-rose-100 to-pink-100 text-rose-800 ring-1 ring-rose-200/80",
  indigo: "bg-gradient-to-br from-indigo-100 to-sky-100 text-indigo-800 ring-1 ring-indigo-200/80",
  emerald: "bg-gradient-to-br from-emerald-100 to-lime-100 text-emerald-800 ring-1 ring-emerald-200/80",
};
