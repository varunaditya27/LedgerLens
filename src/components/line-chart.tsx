export interface Series {
  name: string;
  color: string;
  points: [number, number][];
}

const W = 640;
const H = 340;
const M = { l: 56, r: 120, t: 16, b: 40 };

/** Plain SVG chart. Series are named at their line ends, so there is no legend to decode. */
export function LineChart({
  series,
  xLabel,
  yLabel,
  yFormat,
  xFormat,
  logX = false,
  logY = false,
}: {
  series: Series[];
  xLabel: string;
  yLabel: string;
  yFormat: (v: number) => string;
  xFormat: (v: number) => string;
  logX?: boolean;
  logY?: boolean;
}) {
  const all = series.flatMap((s) => s.points);
  if (!all.length) return <div style={{ aspectRatio: `${W}/${H}` }} />;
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
  const sx = (v: number) => M.l + ((tx(v) - x0) / (x1 - x0 || 1)) * (W - M.l - M.r);
  const sy = (v: number) => H - M.b - ((ty(v) - y0) / (y1 - y0)) * (H - M.t - M.b);
  const yTicks = logY
    ? Array.from({ length: Math.floor(y1) - Math.ceil(y0) + 1 }, (_, i) => 10 ** (Math.ceil(y0) + i))
    : Array.from({ length: Math.round((y1 - y0) / step) + 1 }, (_, i) => y0 + step * i);
  const xTicks = [...new Set(all.map((p) => p[0]))].sort((a, b) => a - b);

  // Line-end labels: push apart any that would overlap.
  const ends = series
    .filter((s) => s.points.length)
    .map((s) => ({ name: s.name, y: sy(s.points[s.points.length - 1][1]) }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 15);
  const labelY = new Map(ends.map((e) => [e.name, e.y]));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${yLabel} against ${xLabel}`}>
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} stroke="var(--color-rule)" />
          <text x={M.l - 8} y={sy(v) + 4} textAnchor="end" className="mono" fontSize={11} fill="var(--color-dim)">{yFormat(v)}</text>
        </g>
      ))}
      {xTicks.map((v) => (
        <text key={v} x={sx(v)} y={H - M.b + 18} textAnchor="middle" className="mono" fontSize={11} fill="var(--color-dim)">{xFormat(v)}</text>
      ))}
      <text x={(M.l + W - M.r) / 2} y={H - 4} textAnchor="middle" className="mono" fontSize={11} fill="var(--color-dim)">{xLabel}</text>
      {series.map((s) => {
        const last = s.points[s.points.length - 1];
        const ly = labelY.get(s.name)!;
        return (
          <g key={s.name}>
            <polyline fill="none" stroke={s.color} strokeWidth={3} strokeLinejoin="round" points={s.points.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")} />
            {s.points.map((p) => (
              <circle key={p[0]} cx={sx(p[0])} cy={sy(p[1])} r={3.5} fill="var(--color-ink)" stroke={s.color} strokeWidth={2} />
            ))}
            <text x={sx(last[0]) + 10} y={ly + 4} className="mono" fontSize={12} fontWeight={500} fill={s.color}>{s.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
