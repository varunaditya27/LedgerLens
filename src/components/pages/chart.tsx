"use client";

import { useMemo, useRef, useState } from "react";

export interface Series {
  name: string;
  color: string;
  points: [number, number][];
}

const M = { l: 74, r: 132, t: 20, b: 46 };

/** Plain SVG chart. Series are named at their line ends, a crosshair reads exact values, `gap` shades the space between two series. */
export function Chart({
  series,
  gap,
  xLabel,
  xFormat,
  yFormat,
  logX = false,
  logY = false,
  w = 960,
  h = 420,
}: {
  series: Series[];
  gap?: [string, string];
  xLabel: string;
  xFormat: (v: number) => string;
  yFormat: (v: number) => string;
  logX?: boolean;
  logY?: boolean;
  w?: number;
  h?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const all = series.flatMap((s) => s.points);

  const geo = useMemo(() => {
    const tx = (v: number) => (logX ? Math.log10(Math.max(v, 1e-9)) : v);
    const ty = (v: number) => (logY ? Math.log10(Math.max(v, 1e-3)) : v);
    const xs = all.map((p) => tx(p[0]));
    const ys = all.map((p) => ty(p[1]));
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    let y0 = Math.min(...ys);
    let y1 = Math.max(...ys);
    const step = y1 - y0 > 0.3 ? 0.1 : 0.05;
    if (!logY) {
      y0 = Math.floor(y0 / step + 1e-9) * step;
      y1 = Math.ceil(y1 / step - 1e-9) * step;
    }
    if (y1 === y0) y1 = y0 + 1;
    const sx = (v: number) => M.l + ((tx(v) - x0) / (x1 - x0 || 1)) * (w - M.l - M.r);
    const sy = (v: number) => h - M.b - ((ty(v) - y0) / (y1 - y0)) * (h - M.t - M.b);
    const yTicks = logY
      ? Array.from({ length: Math.floor(y1) - Math.ceil(y0) + 1 }, (_, i) => 10 ** (Math.ceil(y0) + i))
      : Array.from({ length: Math.round((y1 - y0) / step) + 1 }, (_, i) => y0 + step * i);
    const xTicks = [...new Set(all.map((p) => p[0]))].sort((a, b) => a - b);
    return { sx, sy, yTicks, xTicks };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, logX, logY, w, h]);

  if (!all.length) return <div style={{ aspectRatio: `${w}/${h}` }} />;
  const { sx, sy, yTicks, xTicks } = geo;

  const ends = series
    .map((s) => ({ name: s.name, y: sy(s.points[s.points.length - 1][1]) }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 16);
  const labelY = new Map(ends.map((e) => [e.name, e.y]));

  const band = gap && series.find((s) => s.name === gap[0]) && series.find((s) => s.name === gap[1]);
  const A = gap && series.find((s) => s.name === gap[0]);
  const B = gap && series.find((s) => s.name === gap[1]);

  const move = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * w;
    let best = 0;
    xTicks.forEach((t, i) => {
      if (Math.abs(sx(t) - x) < Math.abs(sx(xTicks[best]) - x)) best = i;
    });
    setCursor(best);
  };
  const cx = cursor === null ? null : xTicks[cursor];

  return (
    <div className="relative">
      <svg ref={svg} viewBox={`0 0 ${w} ${h}`} className="w-full touch-none" role="img" aria-label={`${series.map((s) => s.name).join(" and ")} against ${xLabel}`} onPointerMove={move} onPointerLeave={() => setCursor(null)}>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={M.l} x2={w - M.r} y1={sy(v)} y2={sy(v)} stroke="var(--color-rule)" />
            <text x={M.l - 10} y={sy(v) + 4} textAnchor="end" className="figure" fontSize={12} fill="var(--color-muted)">{yFormat(v)}</text>
          </g>
        ))}
        {xTicks.map((v) => (
          <text key={v} x={sx(v)} y={h - M.b + 22} textAnchor="middle" className="figure" fontSize={12} fill="var(--color-muted)">{xFormat(v)}</text>
        ))}
        <text x={(M.l + w - M.r) / 2} y={h - 6} textAnchor="middle" fontSize={13} fill="var(--color-muted)">{xLabel}</text>

        {band && A && B && (
          <polygon
            fill="var(--color-matched)"
            opacity={0.13}
            className="rise-in"
            points={[...A.points.map((p) => `${sx(p[0])},${sy(p[1])}`), ...[...B.points].reverse().map((p) => `${sx(p[0])},${sy(p[1])}`)].join(" ")}
          />
        )}
        {cx !== null && <line x1={sx(cx)} x2={sx(cx)} y1={M.t} y2={h - M.b} stroke="var(--color-ink)" strokeDasharray="2 5" />}
        {series.map((s, k) => (
          <g key={s.name}>
            <polyline
              fill="none"
              stroke={s.color}
              strokeWidth={4}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              className="strand-draw"
              style={{ animationDelay: `${k * 220}ms`, animationDuration: "1400ms" }}
              points={s.points.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")}
            />
            {s.points.map((p) => (
              <circle key={p[0]} cx={sx(p[0])} cy={sy(p[1])} r={cx === p[0] ? 7 : 4} fill="var(--color-paper)" stroke={s.color} strokeWidth={2.5} style={{ transition: "r 150ms var(--ease-out)" }} />
            ))}
            <text x={sx(s.points[s.points.length - 1][0]) + 14} y={labelY.get(s.name)! + 4} fontSize={15} fontWeight={600} fill={s.color}>{s.name}</text>
          </g>
        ))}
      </svg>
      {cx !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 border border-rule bg-paper-2 px-3 py-2 text-sm"
          style={{ left: `${(sx(cx) / w) * 100}%`, transform: `translateX(${sx(cx) > w * 0.66 ? "calc(-100% - 14px)" : "14px"})` }}
        >
          <p className="figure text-ink-2">{xFormat(cx)}</p>
          {series.map((s) => {
            const p = s.points.find((q) => q[0] === cx);
            return p ? (
              <p key={s.name} className="flex gap-3" style={{ color: s.color }}>
                <span>{s.name}</span>
                <span className="figure ml-auto">{yFormat(p[1])}</span>
              </p>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}

/** What a chart looks like while its numbers are still being measured. */
export function ChartSkeleton({ w = 960, h = 420 }: { w?: number; h?: number }) {
  return (
    <div className="relative" style={{ aspectRatio: `${w}/${h}` }} role="status" aria-label="Measuring">
      <div className="skeleton absolute inset-0" style={{ maskImage: "repeating-linear-gradient(0deg, var(--color-ink) 0 2px, transparent 2px 20%)" }} />
      <p className="pulse absolute inset-0 grid place-items-center text-ink-2">Measuring in your browser…</p>
    </div>
  );
}
