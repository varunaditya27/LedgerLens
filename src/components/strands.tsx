import { clock, money } from "@/lib/format";
import type { Case, Frame } from "@/lib/stage";

const ROW = 92;
const NODE_H = 72;
const NW = 250;
const RX = 550;
const W = RX + NW;
const TOOTH = 6;
const yc = (i: number) => 8 + i * ROW + NODE_H / 2;
const edge = (u: number, v: number) => `M${NW} ${yc(u)} C ${W / 2} ${yc(u)}, ${W / 2} ${yc(v)}, ${RX} ${yc(v)}`;

/** A slip torn along its right edge, the edge that faces the strands. Mirrored for the bank column. */
const SLIP = (() => {
  let d = `M0 0 H${NW - TOOTH}`;
  for (let k = 1; k <= NODE_H / TOOTH; k++) d += ` L${k % 2 ? NW : NW - TOOTH} ${k * TOOTH}`;
  return `${d} H0 Z`;
})();

const TICK = "M0 12 L10 24 L32 -6";

/** The two ledgers as paper slips on a desk. A pen ticks what matched and circles what did not. */
export function Strands({ c, frame, final, compact = false }: { c: Case; frame: Frame; final: boolean; compact?: boolean }) {
  const rows = Math.max(c.left.length, c.right.length);
  const H = 8 + rows * ROW;
  const matchedRight = new Set(frame.match.filter((v) => v !== -1));
  const fresh = new Set(frame.fresh.map(([u]) => u));
  const freshR = new Set(frame.fresh.map(([, v]) => v));
  const isMatch = (u: number, v: number) => frame.match[u] === v;

  return (
    <svg viewBox={`-20 0 ${W + 40} ${H}`} className="w-full overflow-visible" role="img" aria-label="Payments on the left, bank records on the right, strands showing which pairs are matched">
      <g fill="none" strokeLinecap="round">
        {c.adj.flatMap((list, u) =>
          list.filter((v) => !isMatch(u, v)).map((v) => <path key={`c${u}-${v}`} d={edge(u, v)} stroke="var(--color-ghost)" strokeOpacity={0.55} strokeWidth={2} />),
        )}
        {frame.dropped.map(([u, v]) => (
          <path key={`d${u}-${v}`} d={edge(u, v)} stroke="var(--color-lost)" strokeWidth={3} strokeDasharray="3 7" opacity={0.8} />
        ))}
        {frame.match.map((v, u) =>
          v === -1 || fresh.has(u) ? null : <path key={`m${u}-${v}`} d={edge(u, v)} pathLength={1} className="strand-draw" stroke="var(--color-matched)" strokeWidth={7} />,
        )}
        {frame.fresh.map(([u, v]) => (
          <path key={`f${u}-${v}`} d={edge(u, v)} className="strand-flow" stroke="var(--color-rerouted)" strokeWidth={8} />
        ))}
      </g>

      {c.left.map((e, u) => {
        const v = frame.match[u];
        const state = fresh.has(u) ? "rerouted" : v !== -1 ? "matched" : final ? "lost" : "rule";
        return (
          <g key={e.id} transform={`translate(0 ${8 + u * ROW})`}>
            <path d={SLIP} fill="var(--color-slip)" />
            <rect width={8} height={NODE_H} fill={`var(--color-${state})`} style={{ transition: "fill 0.3s" }} />
            <text x={24} y={compact ? 42 : 31} className="figure" fontSize={compact ? 26 : 22} fontWeight={500} fill="var(--color-slip-ink)">{e.id}</text>
            {!compact && <text x={24} y={57} className="figure" fontSize={15} fill="var(--color-slip-muted)">{money(e.amount)}</text>}
            {!compact && <text x={NW - 26} y={57} textAnchor="end" className="figure" fontSize={15} fill="var(--color-slip-muted)">{clock(e.at)}</text>}
            {v !== -1 && !fresh.has(u) && <path key={`t${u}-${v}`} d={TICK} transform={`translate(${NW - 62} 20) scale(0.8)`} pathLength={1} className="pen-draw" fill="none" stroke="var(--color-pen)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
            {v === -1 && final && <ellipse cx={NW / 2} cy={NODE_H / 2} rx={NW / 2 + 14} ry={NODE_H / 2 + 12} pathLength={1} className="pen-draw" fill="none" stroke="var(--color-lost)" strokeWidth={4} transform={`rotate(-1.5 ${NW / 2} ${NODE_H / 2})`} />}
          </g>
        );
      })}
      {c.right.map((e, v) => {
        const state = freshR.has(v) ? "rerouted" : matchedRight.has(v) ? "matched" : final ? "orphan" : "rule";
        return (
          <g key={e.id} transform={`translate(${RX} ${8 + v * ROW})`}>
            <path d={SLIP} fill="var(--color-slip)" transform={`translate(${NW} 0) scale(-1 1)`} />
            <rect x={NW - 8} width={8} height={NODE_H} fill={`var(--color-${state})`} style={{ transition: "fill 0.3s" }} />
            <text x={32} y={compact ? 42 : 31} className="figure" fontSize={compact ? 26 : 22} fontWeight={500} fill="var(--color-slip-ink)">{e.id}</text>
            {!compact && <text x={32} y={57} className="figure" fontSize={15} fill="var(--color-slip-muted)">{money(e.amount)}</text>}
            {!compact && <text x={NW - 26} y={57} textAnchor="end" className="figure" fontSize={15} fill="var(--color-slip-muted)">{clock(e.at)}</text>}
            {matchedRight.has(v) && !freshR.has(v) && <path key={`t${v}`} d={TICK} transform={`translate(${NW - 74} 20) scale(0.8)`} pathLength={1} className="pen-draw" fill="none" stroke="var(--color-pen)" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
            {!matchedRight.has(v) && final && <ellipse cx={NW / 2} cy={NODE_H / 2} rx={NW / 2 + 14} ry={NODE_H / 2 + 12} pathLength={1} className="pen-draw" fill="none" stroke="var(--color-orphan)" strokeWidth={4} transform={`rotate(1.5 ${NW / 2} ${NODE_H / 2})`} />}
          </g>
        );
      })}
    </svg>
  );
}
