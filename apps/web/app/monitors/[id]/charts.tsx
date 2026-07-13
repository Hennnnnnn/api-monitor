"use client";

import { useState } from "react";

export type CheckPoint = {
  t: string; // ISO timestamp
  ok: boolean;
  ms: number | null;
  code: number | null;
  error: string | null;
};

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function niceCeil(v: number): number {
  if (v <= 0) return 100;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

/* ---------- Uptime timeline: satu bar tipis per check, hijau=up merah=down ---------- */
export function UptimeBar({ points }: { points: CheckPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);

  if (points.length === 0) {
    return <EmptyChart label="Belum ada data cek." />;
  }

  const n = points.length;
  const active = hover !== null ? points[hover] : null;

  return (
    <div className="viz-root relative">
      <div className="flex h-14 w-full items-stretch gap-[2px]">
        {points.map((p, i) => (
          <div
            key={i}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className="flex-1 rounded-[3px] transition-opacity"
            style={{
              backgroundColor: p.ok ? "var(--viz-good)" : "var(--viz-critical)",
              opacity: hover === null || hover === i ? 1 : 0.45,
              minWidth: 2,
            }}
          />
        ))}
      </div>

      <div className="mt-2 flex items-center gap-4 text-xs" style={{ color: "var(--viz-muted)" }}>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-[2px]" style={{ backgroundColor: "var(--viz-good)" }} />
          Up
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-[2px]" style={{ backgroundColor: "var(--viz-critical)" }} />
          Down
        </span>
        <span className="ml-auto">{fmtTime(points[0].t)} → {fmtTime(points[n - 1].t)}</span>
      </div>

      {active && (
        <Tooltip indexRatio={(hover! + 0.5) / n}>
          <div className="font-medium" style={{ color: active.ok ? "var(--viz-good)" : "var(--viz-critical)" }}>
            {active.ok ? "UP" : "DOWN"}
          </div>
          <div>{fmtTime(active.t)}</div>
          <div style={{ color: "var(--viz-muted)" }}>
            {active.code ? `HTTP ${active.code}` : active.error ?? "—"}
            {active.ms != null && ` · ${active.ms}ms`}
          </div>
        </Tooltip>
      )}
    </div>
  );
}

/* ---------- Response time: bar per check, di-warnai per status ---------- */
export function ResponseChart({ points }: { points: CheckPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);

  if (points.length === 0) {
    return <EmptyChart label="Belum ada data response time." />;
  }

  const n = points.length;
  // Skala berdasar response cek yang UP saja; cek down (timeout) jangan dipakai
  // biar outlier-nya gak nge-squash variasi response normal.
  const okMs = points.filter((p) => p.ok).map((p) => p.ms ?? 0);
  const maxMs = niceCeil(okMs.length ? Math.max(...okMs, 1) : 1);
  const active = hover !== null ? points[hover] : null;
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="viz-root relative">
      {/* area plot: bar = HTML div, responsif & selalu crisp (tanpa distorsi SVG) */}
      <div className="relative h-80 w-full">
        {/* gridlines + label sumbu (overlay HTML) */}
        {ticks.map((f) => (
          <div
            key={f}
            className="pointer-events-none absolute inset-x-0"
            style={{ top: `${(1 - f) * 100}%` }}
          >
            <div className="border-t" style={{ borderColor: "var(--viz-grid)" }} />
            <span
              className="absolute left-1 rounded px-1 text-xs tabular-nums"
              style={{
                color: "var(--viz-muted)",
                backgroundColor: "var(--viz-surface)",
                transform:
                  f === 1
                    ? "translateY(1px)"
                    : f === 0
                      ? "translateY(-100%)"
                      : "translateY(-50%)",
              }}
            >
              {Math.round(maxMs * f)}ms
            </span>
          </div>
        ))}

        {/* bar anchored ke bawah; cek down = bar merah full-height */}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {points.map((p, i) => {
            const hPct = p.ok ? ((p.ms ?? 0) / maxMs) * 100 : 100;
            return (
              <div
                key={i}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                className="flex-1 rounded-t-[3px] transition-opacity"
                style={{
                  height: `${Math.max(hPct, 1)}%`,
                  backgroundColor: p.ok ? "var(--viz-series)" : "var(--viz-critical)",
                  opacity: hover === null || hover === i ? 1 : 0.45,
                  minWidth: 2,
                }}
              />
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-4 text-xs" style={{ color: "var(--viz-muted)" }}>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-[2px]" style={{ backgroundColor: "var(--viz-series)" }} />
          Response time (up)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-[2px]" style={{ backgroundColor: "var(--viz-critical)" }} />
          Down
        </span>
      </div>

      {active && (
        <Tooltip indexRatio={(hover! + 0.5) / n}>
          <div className="font-medium" style={{ color: "var(--viz-ink)" }}>
            {active.ms != null ? `${active.ms} ms` : "—"}
          </div>
          <div>{fmtTime(active.t)}</div>
          <div style={{ color: active.ok ? "var(--viz-good)" : "var(--viz-critical)" }}>
            {active.ok ? `UP · HTTP ${active.code}` : `DOWN · ${active.error ?? "gagal"}`}
          </div>
        </Tooltip>
      )}
    </div>
  );
}

function Tooltip({
  indexRatio,
  children,
}: {
  indexRatio: number;
  children: React.ReactNode;
}) {
  const leftPct = Math.min(Math.max(indexRatio * 100, 8), 92);
  return (
    <div
      className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs shadow-sm"
      style={{
        left: `${leftPct}%`,
        backgroundColor: "var(--viz-surface, #fff)",
        borderColor: "var(--viz-grid)",
        color: "var(--viz-ink-secondary)",
      }}
    >
      {children}
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-neutral-300 text-sm text-neutral-500 dark:border-neutral-700">
      {label}
    </div>
  );
}
