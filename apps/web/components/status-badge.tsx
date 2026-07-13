import type { MonitorStatus } from "@api-monitor/db";

const cfg: Record<MonitorStatus, { label: string; dot: string; chip: string }> = {
  UP: {
    label: "Up",
    dot: "bg-emerald-500",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  DOWN: {
    label: "Down",
    dot: "bg-red-500",
    chip: "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300",
  },
  PAUSED: {
    label: "Jeda",
    dot: "bg-neutral-400",
    chip: "border-neutral-200 bg-neutral-100 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400",
  },
  PENDING: {
    label: "Menunggu",
    dot: "bg-amber-400",
    chip: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${c.chip}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {status === "UP" && pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full ${c.dot} opacity-60`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${c.dot}`} />
      </span>
      {c.label}
    </span>
  );
}
