"use client";

import { useEffect, useRef } from "react";

const FORMATS = {
  plus1: (v: number) => `+${v.toFixed(1)}`,
  pct1: (v: number) => `${v.toFixed(1)}%`,
  pct0: (v: number) => `${Math.round(v)}%`,
};
export type CountFormat = keyof typeof FORMATS;

/** Server renders the final value; if the figure is below the fold the browser counts up to it on arrival. */
export function CountUp({ to, kind, className = "" }: { to: number; kind: CountFormat; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const format = FORMATS[kind];
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.textContent = format(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1600);
        el.textContent = format(to * (1 - (1 - k) ** 4));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, kind]);
  return (
    <span ref={ref} className={className}>
      {FORMATS[kind](to)}
    </span>
  );
}
