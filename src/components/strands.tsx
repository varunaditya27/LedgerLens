import { clock, money } from "@/lib/format";
import type { Case, Frame } from "@/lib/stage";

const ROW = 92;
const NODE_H = 72;
const LX = 0;
const NW = 250;
const RX = 550;
const W = RX + NW;
const yc = (i: number) => 8 + i * ROW + NODE_H / 2;

const edge = (u: number, v: number) => `M${LX + NW} ${yc(u)} C ${W / 2} ${yc(u)}, ${W / 2} ${yc(v)}, ${RX} ${yc(v)}`;

/** The two ledgers as columns of rows, with a strand for every pairing the rules allow. */
export function Strands({ c, frame, final }: { c: Case; frame: Frame; final: boolean }) {
  const rows = Math.max(c.left.length, c.right.length);
  const H = 8 + rows * ROW;
  const matchedRight = new Set(frame.match.filter((v) => v !== -1));
  const fresh = new Set(frame.fresh.map(([u]) => u));
  const freshR = new Set(frame.fresh.map(([, v]) => v));
  const isMatch = (u: number, v: number) => frame.match[u] === v;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Payments on the left, bank records on the right, strands showing which pairs are matched">
      <g fill="none" strokeLinecap="round">
        {c.adj.flatMap((list, u) =>
          list.filter((v) => !isMatch(u, v)).map((v) => <path key={`c${u}-${v}`} d={edge(u, v)} stroke="var(--color-rule)" strokeWidth={2} />),
        )}
        {frame.dropped.map(([u, v]) => (
          <path key={`d${u}-${v}`} d={edge(u, v)} stroke="var(--color-alarm)" strokeWidth={3} strokeDasharray="3 7" opacity={0.7} />
        ))}
        {frame.match.map((v, u) =>
          v === -1 || fresh.has(u) ? null : <path key={`m${u}`} d={edge(u, v)} stroke="var(--color-lime)" strokeWidth={7} style={{ transition: "stroke 0.3s" }} />,
        )}
        {frame.fresh.map(([u, v]) => (
          <path key={`f${u}-${v}`} d={edge(u, v)} stroke="var(--color-flame)" strokeWidth={8} className="flowing" />
        ))}
      </g>

      {c.left.map((e, u) => {
        const state = fresh.has(u) ? "flame" : frame.match[u] !== -1 ? "lime" : final ? "alarm" : "rule";
        return (
          <g key={e.id} transform={`translate(${LX} ${8 + u * ROW})`}>
            <rect width={NW} height={NODE_H} fill="var(--color-panel)" stroke="var(--color-rule)" />
            <rect x={NW - 8} width={8} height={NODE_H} fill={`var(--color-${state})`} style={{ transition: "fill 0.3s" }} />
            <text x={16} y={30} className="mono" fontSize={22} fontWeight={500} fill="var(--color-paper)">{e.id}</text>
            <text x={16} y={55} className="mono" fontSize={15} fill="var(--color-dim)">{money(e.amount)} · {clock(e.at)}</text>
          </g>
        );
      })}
      {c.right.map((e, v) => {
        const state = freshR.has(v) ? "flame" : matchedRight.has(v) ? "lime" : final ? "sky" : "rule";
        return (
          <g key={e.id} transform={`translate(${RX} ${8 + v * ROW})`}>
            <rect width={NW} height={NODE_H} fill="var(--color-panel)" stroke="var(--color-rule)" />
            <rect width={8} height={NODE_H} fill={`var(--color-${state})`} style={{ transition: "fill 0.3s" }} />
            <text x={22} y={30} className="mono" fontSize={22} fontWeight={500} fill="var(--color-paper)">{e.id}</text>
            <text x={22} y={55} className="mono" fontSize={15} fill="var(--color-dim)">{money(e.amount)} · {clock(e.at)}</text>
          </g>
        );
      })}
    </svg>
  );
}
