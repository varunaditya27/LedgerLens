import Link from "next/link";
import { Reveal, Split } from "@/components/motion/reveal";

const ROOMS = [
  { href: "/stage", title: "How it works", line: "Watch greedy matching fail, then watch the fix, one step at a time.", art: "stage", cls: "tilt-l", offset: "" },
  { href: "/workbench", title: "Workbench", line: "Reconcile a whole day of payments and open any single one to see why it matched.", art: "pixels", cls: "tilt-r", offset: "lg:mt-14" },
  { href: "/lab", title: "Experiments", line: "Rerun the tests in your browser and compare both methods against the answer key.", art: "chart", cls: "tilt-l", offset: "lg:mt-28" },
] as const;

const COLORS = ["#c8f23d", "#c8f23d", "#e8efe9", "#c8f23d", "#b49cff", "#c8f23d", "#ff4565", "#e8efe9", "#c8f23d", "#ff6a2b", "#c8f23d", "#5ccbff"];

function Art({ kind }: { kind: (typeof ROOMS)[number]["art"] }) {
  if (kind === "stage")
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full" aria-hidden="true">
        <g fill="none" strokeWidth={7} strokeLinecap="round">
          <path d="M30 22 C100 22 140 88 210 88" stroke="var(--color-matched)" className="room-swap-a" />
          <path d="M30 88 C100 88 140 22 210 22" stroke="var(--color-rerouted)" className="room-swap-b" />
          <path d="M30 55 H210" stroke="var(--color-slip-ink)" opacity={0.35} />
        </g>
      </svg>
    );
  if (kind === "pixels")
    return (
      <svg viewBox="0 0 240 110" className="h-full w-full" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => (
          <rect key={i} x={(i % 12) * 20 + 2} y={Math.floor(i / 12) * 21 + 3} width={16} height={16} fill={COLORS[(i * 7 + (i >> 2)) % COLORS.length]} className="room-px" style={{ animationDelay: `${(i % 12) * 90 + Math.floor(i / 12) * 140}ms` }} />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 240 110" className="h-full w-full" aria-hidden="true">
      <g fill="none" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="10,20 50,32 90,50 130,64 170,86 210,100" stroke="var(--color-lost)" pathLength={1} className="room-draw" />
        <polyline points="10,16 50,22 90,34 130,44 170,60 210,72" stroke="var(--color-pen)" pathLength={1} className="room-draw" style={{ animationDelay: "250ms" }} />
      </g>
    </svg>
  );
}

export function Rooms() {
  return (
    <section className="container mt-[var(--section-gap)]">
      <Split text="Where to {start}" className="text-[length:var(--text-display)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]" />
      <div className="mt-16 grid gap-12 lg:grid-cols-3 lg:gap-10">
        {ROOMS.map((r, i) => (
          <Reveal key={r.href} i={i * 2} className={r.offset}>
            <Link href={r.href} className={`slip lift ${r.cls} block px-7 pt-7 text-slip-ink no-underline`}>
              <div className="h-28 bg-paper-2 p-3">
                <Art kind={r.art} />
              </div>
              <h3 className="mt-6 text-[length:var(--text-section)] font-extrabold uppercase leading-none">{r.title}</h3>
              <p className="mt-4 max-w-[28ch] text-ink-2">{r.line}</p>
              <span className="btn btn--solid btn--small mt-6">Open</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
