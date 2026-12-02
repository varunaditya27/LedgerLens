import Link from "next/link";
import { Reveal, Split } from "@/components/motion/reveal";

const ROOMS = [
  { href: "/stage", title: "Stage", line: "Watch greedy fail and the swap fix it, one step at a time.", art: "stage" },
  { href: "/workbench", title: "Workbench", line: "Reconcile a whole day of payments. Click any square.", art: "pixels" },
  { href: "/lab", title: "Lab", line: "Score both methods against a truth the matcher never sees.", art: "chart" },
] as const;

const COLORS = ["#c8f23d", "#c8f23d", "#e8efe9", "#c8f23d", "#b49cff", "#c8f23d", "#ff4565", "#e8efe9", "#c8f23d", "#ff6a2b", "#c8f23d", "#5ccbff"];

function Art({ kind }: { kind: (typeof ROOMS)[number]["art"] }) {
  if (kind === "stage")
    return (
      <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
        <g fill="none" strokeWidth={6} strokeLinecap="round">
          <path d="M30 24 C100 24 140 96 210 96" stroke="currentColor" className="room-swap-a" />
          <path d="M30 96 C100 96 140 24 210 24" stroke="currentColor" className="room-swap-b" />
          <path d="M30 60 H210" stroke="currentColor" opacity={0.4} />
        </g>
      </svg>
    );
  if (kind === "pixels")
    return (
      <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => (
          <rect key={i} x={(i % 12) * 20 + 2} y={Math.floor(i / 12) * 22 + 4} width={16} height={16} fill={COLORS[(i * 7 + (i >> 2)) % COLORS.length]} className="room-px" style={{ animationDelay: `${(i % 12) * 90 + Math.floor(i / 12) * 140}ms` }} />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
      <g fill="none" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="10,20 50,32 90,50 130,64 170,86 210,104" stroke="#ff4565" pathLength={1} className="room-draw" />
        <polyline points="10,18 50,24 90,36 130,46 170,62 210,76" stroke="#c8f23d" pathLength={1} className="room-draw" style={{ animationDelay: "250ms" }} />
      </g>
    </svg>
  );
}

export function Rooms() {
  return (
    <section className="mt-[var(--section-gap)]">
      <div className="container">
        <Split text="Three ways in." className="text-[length:var(--text-display)] font-extrabold uppercase leading-[0.88] tracking-[var(--tracking-display)]" />
      </div>
      <div className="mt-14 border-b border-rule">
        {ROOMS.map((r, i) => (
          <Reveal key={r.href} i={i}>
            <Link href={r.href} className="room group relative isolate block overflow-hidden border-t border-rule no-underline">
              <div className="container grid items-center gap-6 py-10 lg:grid-cols-[6fr_4fr_2fr] lg:py-12">
                <span className="numeral text-[length:var(--text-hero)] uppercase transition-transform duration-[var(--dur-long)] ease-[var(--ease-out)] group-hover:translate-x-4">{r.title}</span>
                <p className="max-w-[30ch] text-[length:var(--text-lead)] text-ink-2 transition-colors duration-[var(--dur-short)] group-hover:text-accent-ink">{r.line}</p>
                <div className="h-24 text-accent transition-colors duration-[var(--dur-short)] group-hover:text-accent-ink lg:ml-auto lg:h-28 lg:w-full">
                  <Art kind={r.art} />
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
