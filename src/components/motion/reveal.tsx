"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import { useIn } from "./use-in";

export function Reveal({
  as: Tag = "div",
  i = 0,
  className = "",
  children,
}: {
  as?: ElementType;
  i?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useIn<HTMLElement>();
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ "--i": i } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** A headline whose words rise out of a mask. Wrap words in { } to highlight them in lime. */
export function Split({ as: Tag = "h2", text, className = "" }: { as?: ElementType; text: string; className?: string }) {
  const ref = useIn<HTMLElement>(0.3);
  const words: { w: string; lit: boolean; closes: boolean }[] = [];
  for (const raw of text.split(" ")) {
    const open = raw.startsWith("{");
    const prev = words[words.length - 1];
    const on = open || (!!prev && prev.lit && !prev.closes);
    words.push({ w: raw.replace(/[{}]/g, ""), lit: on, closes: raw.endsWith("}") });
  }
  return (
    <Tag ref={ref} className={`split ${className}`} aria-label={text.replace(/[{}]/g, "")}>
      {words.map(({ w, lit: on }, i) => (
        <span key={i} aria-hidden="true">
          <span className="split-mask">
            <span className={`split-word ${on ? "hl" : ""}`} style={{ "--i": i } as CSSProperties}>
              {w}
            </span>
          </span>
          {" "}
        </span>
      ))}
    </Tag>
  );
}
