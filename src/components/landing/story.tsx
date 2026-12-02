"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMemo, useRef, useState } from "react";
import { Strands } from "@/components/strands";
import { money } from "@/lib/format";
import { greedyFrames, maximumFrames, shuffleCase } from "@/lib/stage";

gsap.registerPlugin(ScrollTrigger);

/** Scrolling is the playhead. Six payments, six records: first the obvious method, then the one that reshuffles. */
export function Story() {
  const c = useMemo(() => shuffleCase(1), []);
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
  const end = idx === g.length - 1 || idx === frames.length - 1;
  const stuck = c.left.reduce((s, e, u) => (frame.match[u] === -1 ? s + e.amount : s), 0);
  const good = frame.size === c.left.length;

  return (
    <section ref={track} className="relative" style={{ height: "640svh" }} aria-label="How greedy matching fails and maximum matching fixes it">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="container pt-24">
          <h2 className="max-w-[18ch] text-[length:var(--text-section)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]">
            Why the obvious method <span className="hl in">loses money</span>
          </h2>
        </div>
        <div className="container mt-8 grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <div>
            <p key={greedy ? "g" : "m"} className="animate-[rise_700ms_var(--ease-out)_both] text-[length:var(--text-lead)] text-ink-2">
              {greedy ? "Method one: greedy" : "Method two: maximum matching"}
            </p>
            <p className="numeral mt-3 transition-colors duration-[var(--dur-long)]" style={{ fontSize: "clamp(6rem, 12vw, 11rem)", color: end ? (good ? "var(--color-matched)" : "var(--color-lost)") : "var(--color-ink)" }} aria-live="polite">
              {frame.size}
              <span className="text-muted" style={{ fontSize: "0.36em", marginLeft: "0.1em" }}>of {c.left.length} matched</span>
            </p>
            <p key={idx} className="hand mt-6 min-h-[3.2em] max-w-[22ch] animate-[rise_500ms_var(--ease-out)_both] text-[length:var(--text-2xl)] leading-tight text-accent">
              {frame.caption}
            </p>
            <p className="figure mt-1 h-6 text-sm transition-opacity duration-[var(--dur-long)]" style={{ color: stuck ? "var(--color-lost)" : "var(--color-matched)", opacity: end ? 1 : 0 }}>
              {stuck ? `${money(stuck)} looks unpaid, but it is not` : "Every payment accounted for"}
            </p>
          </div>
          <Strands c={c} frame={frame} final={end} />
        </div>
        <div className="container mt-8">
          <div className="h-px w-full bg-rule">
            <div ref={bar} className="h-[3px] -translate-y-px origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
          </div>
          <p className="label mt-3 transition-opacity duration-[var(--dur-long)]" style={{ opacity: idx === 0 ? 1 : 0 }}>Keep scrolling to step through it</p>
        </div>
      </div>
    </section>
  );
}
