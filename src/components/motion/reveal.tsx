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

/** A headline whose words rise out of a mask, one after another. */
export function Split({ as: Tag = "h2", text, className = "" }: { as?: ElementType; text: string; className?: string }) {
  const ref = useIn<HTMLElement>(0.3);
  return (
    <Tag ref={ref} className={`split ${className}`} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden="true">
          <span className="split-mask">
            <span className="split-word" style={{ "--i": i } as CSSProperties}>
              {w}
            </span>
          </span>
          {" "}
        </span>
      ))}
    </Tag>
  );
}
