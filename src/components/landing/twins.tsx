import { Reveal, Split } from "@/components/motion/reveal";

const L = 60;
const R = 590;
const SW = 250;
const path = (y1: number, y2: number) => `M${L + SW} ${y1} C 430 ${y1}, 430 ${y2}, ${R} ${y2}`;

function Slip({ x, y, id, time }: { x: number; y: number; id: string; time: string }) {
  return (
    <g transform={`translate(${x} ${y - 36})`}>
      <rect width={SW} height={72} fill="var(--color-slip)" />
      <rect x={x < 300 ? SW - 8 : 0} width={8} height={72} fill="var(--color-unsure)" />
      <text x={24} y={32} className="figure" fontSize={22} fill="var(--color-slip-ink)">{id}</text>
      <text x={24} y={58} className="figure" fontSize={15} fill="var(--color-slip-muted)">₹500.00, {time}</text>
    </g>
  );
}

/** Two identical payments, two identical records: both pairings are valid, so the strands alternate between them. */
export function Twins() {
  return (
    <section className="container mt-[var(--section-gap)] grid items-center gap-14 lg:grid-cols-[5fr_7fr]">
      <div>
        <Split text="When two answers are {equally right}" className="text-[length:var(--text-display)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]" />
        <Reveal i={3} className="mt-8 max-w-[36ch] text-[length:var(--text-lead)] text-ink-2">
          Two identical payments can swap records and the totals still add up. LedgerLens flags these pairs so you can confirm them.
        </Reveal>
      </div>
      <Reveal i={2}>
        <svg viewBox="0 0 900 270" className="w-full" role="img" aria-label="Two identical payments and two identical records, with strands that alternate between two equally valid pairings">
          <g fill="none" strokeWidth={8} strokeLinecap="round" stroke="var(--color-unsure)">
            <g className="twin-a">
              <path d={path(80, 80)} />
              <path d={path(200, 200)} />
            </g>
            <g className="twin-b">
              <path d={path(80, 200)} />
              <path d={path(200, 80)} />
            </g>
          </g>
          {[80, 200].map((y, i) => (
            <g key={y}>
              <Slip x={L} y={y} id={`Payment ${i + 1}`} time={i ? "10:00" : "10:00"} />
              <Slip x={R} y={y} id={`Record ${i + 1}`} time="10:01" />
            </g>
          ))}
        </svg>
        <p className="hand mt-4 text-[length:var(--text-2xl)] text-unsure">Either pairing balances the books.</p>
      </Reveal>
    </section>
  );
}
