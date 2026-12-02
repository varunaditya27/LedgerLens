"use client";

import { useEffect, useMemo, useState } from "react";
import { Strands } from "@/components/strands";
import { greedyFrames, maximumFrames, pitchCase } from "@/lib/stage";

/** A live demo that plays on its own: greedy gets stuck, the swap fixes it, then it starts over. */
export function HeroStage() {
  const c = useMemo(() => pitchCase(), []);
  const frames = useMemo(() => [...greedyFrames(c), ...maximumFrames(c)], [c]);
  const [i, setI] = useState(frames.length - 1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const run = (n: number): ReturnType<typeof setTimeout> =>
      setTimeout(() => {
        setI(n);
        timer = run((n + 1) % frames.length);
      }, n === 0 ? 700 : n === frames.length - 1 || n === 3 ? 2600 : 1250);
    let timer = run(0);
    return () => clearTimeout(timer);
  }, [frames.length]);

  const frame = frames[i];
  const greedy = i < 4;
  const end = i === 3 || i === frames.length - 1;
  const good = frame.size === c.left.length;

  return (
    <div>
      <div className="mb-8 flex items-end justify-between gap-6">
        <p className="text-[length:var(--text-lg)] text-ink-2">{greedy ? "Greedy" : "Maximum"}</p>
        <p className="numeral text-8xl transition-colors duration-[var(--dur-long)]" style={{ color: end ? (good ? "var(--color-matched)" : "var(--color-lost)") : "var(--color-ink)" }} aria-live="off">
          {frame.size}
          <span className="text-muted" style={{ fontSize: "0.42em", marginLeft: "0.12em" }}>of {c.left.length} matched</span>
        </p>
      </div>
      <Strands c={c} frame={frame} final={end} compact />
      <p key={i} className="hand mt-6 min-h-[2.4em] max-w-[24ch] animate-[rise_500ms_var(--ease-out)_both] text-[length:var(--text-3xl)] leading-tight text-accent">
        {frame.caption}
      </p>
    </div>
  );
}
