"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMemo, useRef, useState } from "react";
import { Strands } from "@/components/strands";
import { money } from "@/lib/format";
import { greedyFrames, maximumFrames, pitchCase } from "@/lib/stage";

gsap.registerPlugin(ScrollTrigger);

/** Scrolling is the playhead: eight frames, first greedy matching, then the search that fixes it. */
export function Story() {
  const c = useMemo(() => pitchCase(), []);
  const g = useMemo(() => greedyFrames(c), [c]);
  const m = useMemo(() => maximumFrames(c), [c]);
  const frames = useMemo(() => [...g, ...m], [g, m]);
  const [idx, setIdx] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: track.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          setIdx(Math.min(frames.length - 1, Math.floor(self.progress * frames.length)));
          gsap.set(bar.current, { scaleX: self.progress });
        },
      });
    },
    { scope: track, dependencies: [frames.length] },
  );

  const greedy = idx < g.length;
  const frame = frames[idx];
  const final = idx === g.length - 1 || idx === frames.length - 1;
  const stuck = c.left.reduce((s, e, u) => (frame.match[u] === -1 ? s + e.amount : s), 0);

  return (
    <section ref={track} className="relative" style={{ height: "520svh" }} aria-label="How greedy matching fails and maximum matching fixes it">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="container grid items-center gap-10 pt-20 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <div>
            <p key={greedy ? "g" : "m"} className="label animate-[rise_700ms_var(--ease-out)_both] text-[length:var(--text-lead)] text-ink">
              {greedy ? "Greedy: first free record wins" : "Maximum matching: rework earlier picks"}
            </p>
            <div
              className="numeral mt-4"
              style={{
                fontSize: "var(--text-numeral)",
                color: final ? (frame.size === c.left.length ? "var(--color-matched)" : "var(--color-lost)") : "var(--color-ink)",
                transition: "color 400ms var(--ease-out)",
              }}
              aria-live="polite"
            >
              {frame.size}
              <span className="text-muted" style={{ fontSize: "0.4em", marginLeft: "0.1em" }}>of {c.left.length}</span>
            </div>
            <p key={idx} className="figure mt-8 min-h-14 animate-[rise_500ms_var(--ease-out)_both] text-[length:var(--text-lg)] text-ink">
              {frame.caption}
            </p>
            <p className="figure mt-2 h-6 text-sm transition-opacity duration-[var(--dur-long)]" style={{ color: stuck ? "var(--color-lost)" : "var(--color-matched)", opacity: final ? 1 : 0 }}>
              {money(stuck)} unreconciled
            </p>
          </div>
          <Strands c={c} frame={frame} final={final} />
        </div>
        <div className="container mt-10">
          <div className="h-px w-full bg-rule">
            <div ref={bar} className="h-[3px] -translate-y-px origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
          </div>
          <p className="label mt-3 transition-opacity duration-[var(--dur-long)]" style={{ opacity: idx === 0 ? 1 : 0 }}>Scroll</p>
        </div>
      </div>
    </section>
  );
}
