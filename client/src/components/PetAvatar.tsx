export function getAiPetImage(species: string): string {
  const s = species.toLowerCase();
  if (s.includes("dog")) return "/ai-pets/dog.jpg";
  if (s.includes("cat")) return "/ai-pets/cat.jpg";
  if (s.includes("rabbit") || s.includes("bunny")) return "/ai-pets/rabbit.jpg";
  if (s.includes("bird")) return "/ai-pets/bird.jpg";
  return "/ai-pets/dog.jpg";
}

export function PetAvatar({
  name,
  species,
  photoUrl,
  sizeClass = "h-12 w-12",
  showAiBadge = false,
}: {
  name: string;
  species: string;
  photoUrl?: string | null;
  sizeClass?: string;
  showAiBadge?: boolean;
}) {
  const isAi = !photoUrl;
  const src = photoUrl || getAiPetImage(species);

  return (
    <div className={`relative shrink-0 overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100 ${sizeClass}`}>
      <img
        src={src}
        alt={`${name} (${species})`}
        className="h-full w-full object-cover"
      />
      {showAiBadge && isAi && (
        <span
          title="AI-generated default portrait"
          className="absolute bottom-1 right-1 rounded-md bg-stone-900/75 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur"
        >
          AI
        </span>
      )}
    </div>
  );
}
