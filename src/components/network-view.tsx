import type { NetFrame, NetTrace } from "@/engine";
import type { Case } from "@/lib/stage";
import type { TraceEntry } from "@/components/trace-log";

const ROW = 74;
const X = { s: 36, left: 250, right: 560, t: 774 };
const R = 24;
const W = 810;

/** The real flow network. Lime arcs carry a unit of flow; dashed orange arcs are the reverse arcs that let a path undo an earlier match. */
export function NetworkView({ c, trace, frame }: { c: Case; trace: NetTrace; frame: NetFrame }) {
  const { nLeft, nRight, arcs } = trace;
  const rows = Math.max(nLeft, nRight);
  const H = 60 + (rows - 1) * ROW + 60;
  const T = nLeft + nRight + 1;
  const pos = (v: number): [number, number] => {
    if (v === 0) return [X.s, H / 2];
    if (v === T) return [X.t, H / 2];
    if (v <= nLeft) return [X.left, 60 + (v - 1) * ROW];
    return [X.right, 60 + (v - nLeft - 1) * ROW];
  };
  const name = (v: number) => (v === 0 ? "Source" : v === T ? "Sink" : v <= nLeft ? c.left[v - 1].id : c.right[v - nLeft - 1].id);
  const curve = (a: number, b: number, bend = 0) => {
    const [x1, y1] = pos(a);
    const [x2, y2] = pos(b);
    const mx = (x1 + x2) / 2;
    return `M${x1} ${y1 + bend} C ${mx} ${y1 + bend}, ${mx} ${y2 + bend}, ${x2} ${y2 + bend}`;
  };
  const onPath = new Set<string>();
  for (let i = 0; i + 1 < frame.path.length; i++) onPath.add(`${frame.path[i]}>${frame.path[i + 1]}`);

  return (
    <svg viewBox={`-6 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label="The flow network: a source, the payments, the bank records and a sink, with the capacity left on every arc">
      <defs>
        {[["rule", "var(--color-ghost)"], ["lime", "var(--color-matched)"], ["flame", "var(--color-rerouted)"]].map(([id, fill]) => (
          <marker key={id} id={`ah-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10z" fill={fill} />
          </marker>
        ))}
      </defs>
      <g fill="none" strokeLinecap="round">
        {arcs.map(([a, b], k) => {
          const used = frame.cap[2 * k] === 0;
          const fwdPath = onPath.has(`${a}>${b}`);
          const backPath = onPath.has(`${b}>${a}`);
          return (
            <g key={k}>
              {!used && !fwdPath && <path d={curve(a, b)} stroke="var(--color-ghost)" strokeOpacity={0.5} strokeWidth={1.8} markerEnd="url(#ah-rule)" />}
              {used && !backPath && <path d={curve(a, b)} stroke="var(--color-matched)" strokeWidth={5} markerEnd="url(#ah-lime)" />}
              {used && <path d={curve(b, a, 7)} stroke="var(--color-rerouted)" strokeOpacity={backPath ? 0 : 0.55} strokeWidth={2.2} strokeDasharray="4 5" markerEnd="url(#ah-flame)" />}
              {(fwdPath || backPath) && (
                <path d={fwdPath ? curve(a, b) : curve(b, a, 7)} className="strand-flow" stroke="var(--color-rerouted)" strokeWidth={6} markerEnd="url(#ah-flame)" />
              )}
            </g>
          );
        })}
      </g>
      {Array.from({ length: T + 1 }, (_, v) => {
        const [x, y] = pos(v);
        const hot = frame.path.includes(v);
        const special = v === 0 || v === T;
        return (
          <g key={v}>
            <circle cx={x} cy={y} r={special ? R + 4 : R} fill={special ? "var(--color-slip)" : "var(--color-paper-2)"} stroke={hot ? "var(--color-rerouted)" : "var(--color-ghost)"} strokeWidth={hot ? 4 : 2} style={{ transition: "stroke 0.3s" }} />
            <text x={x} y={y + 5} textAnchor="middle" className="figure" fontSize={special ? 12 : 14} fontWeight={500} fill={special ? "var(--color-slip-ink)" : "var(--color-ink)"}>
              {special ? (v === 0 ? "Source" : "Sink") : name(v)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Plain-words description of one augmenting path. */
export function pathCaption(c: Case, trace: NetTrace, frame: NetFrame, index: number): string {
  if (index === 0) return "The network starts empty: every arc has room for one unit.";
  const T = trace.nLeft + trace.nRight + 1;
  const name = (v: number) => (v === 0 ? "Source" : v === T ? "Sink" : v <= trace.nLeft ? c.left[v - 1].id : c.right[v - trace.nLeft - 1].id);
  const back = hasBackStep(trace, frame);
  return `Path found: ${frame.path.map(name).join(", ")}.${back ? " A backwards step undoes an earlier match." : ""}`;
}

export const hasBackStep = (trace: NetTrace, f: NetFrame) =>
  f.path.some((v, i) => i > 0 && v > 0 && v <= trace.nLeft && f.path[i - 1] > trace.nLeft && f.path[i - 1] <= trace.nLeft + trace.nRight);

/** One entry per search, in plain words, and a closing entry for the search that finds no path. */
export function searchLog(c: Case, trace: NetTrace): { entries: TraceEntry[]; closing: TraceEntry } {
  const { nLeft, nRight } = trace;
  const T = nLeft + nRight + 1;
  const isLeft = (v: number) => v >= 1 && v <= nLeft;
  const isRight = (v: number) => v > nLeft && v < T;
  const name = (v: number) => (v === 0 ? "Source" : v === T ? "Sink" : isLeft(v) ? c.left[v - 1].id : c.right[v - nLeft - 1].id);
  const pairs = (f: NetFrame) => trace.arcs.flatMap(([a, b], k) => (isLeft(a) && isRight(b) && f.cap[2 * k] === 0 ? [`${name(a)}-${name(b)}`] : []));

  const entries = trace.frames.slice(1).map((f, i): TraceEntry => {
    const before = pairs(trace.frames[i]);
    const now = pairs(f);
    const added = now.filter((x) => !before.includes(x));
    const dropped = before.filter((x) => !now.includes(x));
    const walk = [`Start at ${name(f.path[1])}, which has no record yet.`];
    for (let k = 1; k < f.path.length - 1; k++) {
      const u = f.path[k];
      const v = f.path[k + 1];
      if (isLeft(u)) walk.push(`${name(u)} tries ${name(v)}.`);
      else if (isLeft(v)) walk.push(`${name(u)} is held by ${name(v)}, so go back to ${name(v)}.`);
      else walk.push(`${name(u)} is free, so the path ends.`);
    }
    const change = `Added ${added.join(", ")}${dropped.length ? `, dropped ${dropped.join(", ")}` : ""}. Matched so far: ${i + 1} of ${nLeft}.`;
    return {
      head: `Search ${i + 1}: ${added.join(", ")}${dropped.length ? ` (drops ${dropped.join(", ")})` : ""}`,
      plain: `${walk.join(" ")} ${change}`,
      detail: `Looked at, in order: ${f.search.map(name).join(", ")}. The search stops as soon as it reaches the sink.`,
    };
  });
  const closing: TraceEntry = {
    head: `Search ${entries.length + 1}: no path`,
    plain: `The search starts at the source and cannot reach the sink. No path is left, so ${trace.size} is the maximum.`,
    detail: `Looked at, in order: ${trace.endSearch.map(name).join(", ")}. The sink is not among them.`,
  };
  return { entries, closing };
}
