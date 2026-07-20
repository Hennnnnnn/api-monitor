import type { MonitorStatus } from "@api-monitor/db";

const cfg: Record<MonitorStatus, { label: string; dot: string; chip: string }> = {
  UP: {
    label: "Up",
    dot: "bg-emerald-600",
    chip: "border-emerald-300 bg-emerald-100 text-emerald-800 shadow-sm shadow-emerald-500/10 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  DOWN: {
    label: "Down",
    dot: "bg-red-600",
    chip: "border-red-300 bg-red-100 text-red-800 shadow-sm shadow-red-500/10 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
  },
  PAUSED: {
    label: "Jeda",
    dot: "bg-slate-400",
    chip: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400",
  },
  PENDING: {
    label: "Menunggu",
    dot: "bg-amber-500",
    chip: "border-amber-300 bg-amber-100 text-amber-800 shadow-sm shadow-amber-500/10 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
};

export function StatusBadge({
  status,
  pulse = true,
}: {
  status: MonitorStatus;
  pulse?: boolean;
}) {
  const c = cfg[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg border-2 px-3 py-1 text-xs font-bold uppercase tracking-wide ${c.chip}`}
    >
      <span className="relative flex h-2 w-2">
        {status === "UP" && pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full ${c.dot} opacity-75`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${c.dot}`} />
      </span>
      {c.label}
    </span>
  );
}
