export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "warning" | "danger" | "success";
}) {
  const toneClasses: Record<typeof tone, string> = {
    default: "border-slate-200",
    warning: "border-amber-300",
    danger: "border-red-300",
    success: "border-emerald-300",
  };

  return (
    <div
      className={`rounded-lg border bg-white p-4 shadow-sm ${toneClasses[tone]}`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
