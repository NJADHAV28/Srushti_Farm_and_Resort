'use client';
import { useState } from 'react';

/*
 * Dashboard charts (plain SVG, no chart library).
 * Palette validated with the dataviz validator against both surfaces:
 *   booked  #2f7d3a (light) / #3f9a4c (dark)
 *   pending #4a62c4 (light) / #7186e0 (dark)
 *   blocked = neutral gray with a 45° hatch texture (state, not a hue)
 * Colors live in CSS variables so dark mode uses its own validated steps.
 */
export const chartVars = `
  .sfr-chart { --c-booked:#2f7d3a; --c-pending:#4a62c4; --c-blocked:#8f8a7c; --c-free:rgb(var(--ink)/.06); --c-grid:rgb(var(--ink)/.08); }
  [data-theme='dark'] .sfr-chart { --c-booked:#3f9a4c; --c-pending:#7186e0; --c-blocked:#6c685d; }
`;

type Tip = { x: number; y: number; title: string; value: string } | null;

function Tooltip({ tip }: { tip: Tip }) {
  if (!tip) return null;
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-ink/10 bg-surface px-3 py-2 text-xs shadow-lg" style={{ left: tip.x, top: tip.y - 8 }}>
      <p className="text-muted">{tip.title}</p>
      <p className="font-semibold text-ink">{tip.value}</p>
    </div>
  );
}

/** Single-series vertical bar chart: thin bars, rounded data-ends, recessive grid, hover tooltip. */
export function BarChart({
  data,
  format,
  label,
  height = 180,
  max: forcedMax,
  tickEvery = 1,
}: {
  data: { key: string; label: string; value: number }[];
  format: (n: number) => string;
  label: string;
  height?: number;
  max?: number;
  tickEvery?: number;
}) {
  const [tip, setTip] = useState<Tip>(null);
  const max = forcedMax ?? Math.max(1, ...data.map((d) => d.value));
  const W = 600;
  const padL = 0;
  const bw = (W - padL) / data.length;
  const barW = Math.max(3, Math.min(22, bw - 4)); // ≥2px surface gap between bars
  const gridLines = [0.25, 0.5, 0.75, 1];

  return (
    <figure className="sfr-chart relative">
      <svg viewBox={`0 0 ${W} ${height + 22}`} className="h-auto w-full overflow-visible" role="img" aria-label={label} onMouseLeave={() => setTip(null)}>
        {gridLines.map((g) => (
          <line key={g} x1={0} x2={W} y1={height - g * height} y2={height - g * height} stroke="var(--c-grid)" strokeWidth={1} />
        ))}
        <line x1={0} x2={W} y1={height} y2={height} stroke="rgb(var(--ink)/.25)" strokeWidth={1} />
        {data.map((d, i) => {
          const h = (d.value / max) * height;
          const x = padL + i * bw + (bw - barW) / 2;
          const r = Math.min(4, barW / 2, h);
          // rounded top only — anchored flat to the baseline
          const path = h > 0 ? `M${x},${height} V${height - h + r} Q${x},${height - h} ${x + r},${height - h} H${x + barW - r} Q${x + barW},${height - h} ${x + barW},${height - h + r} V${height} Z` : '';
          return (
            <g key={d.key}>
              {path && <path d={path} fill="var(--c-booked)" />}
              {/* oversized hit target */}
              <rect
                x={padL + i * bw}
                y={0}
                width={bw}
                height={height}
                fill="transparent"
                onMouseEnter={(e) => {
                  const box = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                  const scale = box.width / W;
                  setTip({ x: (x + barW / 2) * scale, y: (height - h) * scale, title: d.label, value: format(d.value) });
                }}
              />
              {i % tickEvery === 0 && (
                <text x={x + barW / 2} y={height + 15} textAnchor="middle" fontSize={10} fill="rgb(var(--muted))">
                  {d.label.split(' ')[0]}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
      <details className="mt-2 text-xs text-muted">
        <summary className="cursor-pointer">View as table</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-b border-ink/5">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-right tabular-nums">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

const STATE_LABEL = { booked: 'Booked (paid)', pending: 'Pending payment / verification', blocked: 'Blocked', free: 'Available' } as const;

/** 60-day occupancy strip: one cell per night with legend, texture for "blocked", and tooltips. */
export function OccupancyStrip({ days }: { days: { date: string; state: keyof typeof STATE_LABEL }[] }) {
  const [tip, setTip] = useState<Tip>(null);
  return (
    <figure className="sfr-chart relative">
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted" aria-label="Legend">
        {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px]" style={s === 'blocked' ? { background: 'repeating-linear-gradient(45deg,var(--c-blocked) 0 2px,transparent 2px 4px)' } : { background: `var(--c-${s})` }} />
            {STATE_LABEL[s]}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[2px] sm:grid-cols-[repeat(30,minmax(0,1fr))]" onMouseLeave={() => setTip(null)}>
        {days.map((d) => (
          <div
            key={d.date}
            className="aspect-square rounded-[4px]"
            style={d.state === 'blocked' ? { background: 'repeating-linear-gradient(45deg,var(--c-blocked) 0 2px,transparent 2px 4px)' } : { background: `var(--c-${d.state})` }}
            aria-label={`${d.date}: ${STATE_LABEL[d.state]}`}
            role="img"
            onMouseEnter={(e) => {
              const parent = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
              const r = e.currentTarget.getBoundingClientRect();
              setTip({ x: r.left - parent.left + r.width / 2, y: r.top - parent.top + 28, title: new Date(d.date + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }), value: STATE_LABEL[d.state] });
            }}
          />
        ))}
      </div>
      <Tooltip tip={tip} />
    </figure>
  );
}
