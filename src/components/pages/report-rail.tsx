"use client";

import { useEffect, useState } from "react";

export interface Heading {
  id: string;
  text: string;
}

/** A contents list that stays in view and marks the section being read. */
export function ReportRail({ headings }: { headings: Heading[] }) {
  const [now, setNow] = useState(headings[0]?.id ?? "");
  const [read, setRead] = useState(0);

  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setNow(top.target.id);
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    els.forEach((e) => io.observe(e));
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setRead(max > 0 ? Math.min(1, scrollY / max) : 0);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      removeEventListener("scroll", onScroll);
    };
  }, [headings]);

  return (
    <nav aria-label="Contents" className="sticky top-28 hidden self-start lg:block">
      <div className="h-[3px] w-full bg-rule" aria-hidden="true">
        <div className="h-[3px] origin-left bg-accent" style={{ transform: `scaleX(${read})` }} />
      </div>
      <p className="figure mt-3 text-sm text-muted">{Math.round(read * 100)}% read</p>
      <ol className="mt-6 space-y-1">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={now === h.id ? "location" : undefined}
              className="block border-l-2 border-rule py-1.5 pl-4 text-sm text-ink-2 transition-colors hover:text-ink aria-[current=location]:border-accent aria-[current=location]:text-ink"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
