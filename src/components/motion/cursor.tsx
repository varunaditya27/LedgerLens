"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";

export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ring.current;
    if (!el || window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      el.dataset.on = "true";
      x(e.clientX);
      y(e.clientY);
      el.dataset.hot = String(!!(e.target as Element).closest("a, button, canvas, input, [role=button]"));
    };
    const leave = () => (el.dataset.on = "false");
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <div ref={ring} className="ring" aria-hidden="true">
      <i />
    </div>
  );
}
