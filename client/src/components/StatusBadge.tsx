const STATUS_STYLES: Record<string, { label: string; dot: string; classes: string }> = {
  PENDING: { label: "Pending", dot: "bg-amber-500", classes: "bg-amber-50 text-amber-800 border-amber-200/80" },
  CONFIRMED: { label: "Confirmed", dot: "bg-teal-500", classes: "bg-teal-50 text-teal-800 border-teal-200/80" },
  IN_PROGRESS: { label: "In Progress", dot: "bg-sky-500", classes: "bg-sky-50 text-sky-800 border-sky-200/80" },
  COMPLETED: { label: "Completed", dot: "bg-emerald-500", classes: "bg-emerald-50 text-emerald-800 border-emerald-200/80" },
  CANCELLED: { label: "Cancelled", dot: "bg-stone-400", classes: "bg-stone-100 text-stone-600 border-stone-200" },
};

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.PENDING;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.classes}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
