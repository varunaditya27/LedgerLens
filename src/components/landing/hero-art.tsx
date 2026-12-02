"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { useRef } from "react";

const ROWS = 8;
const LX = 210;
const RX = 690;
const BW = 190;
const Y = (i: number) => 70 + i * 86;
const mid = (i: number) => Y(i) + 26;
const strand = (a: number, b: number) => `M${LX + BW} ${mid(a)} C ${(LX + BW + RX) / 2} ${mid(a)}, ${(LX + BW + RX) / 2} ${mid(b)}, ${RX} ${mid(b)}`;
const ID = ["0412", "0413", "0415", "0416", "0418", "0419", "0421", "0422"];
// Row 3 and row 4 trade partners: the swap the page is about.
const PAIRS: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 4], [4, 3], [5, 5], [6, 6], [7, 7]];

/** Two ledgers drawn across the right half. Strands draw in, then one pair keeps trading places. */
export function HeroArt() {
  const root = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".l-row", { x: -60, autoAlpha: 0, duration: 1, stagger: 0.07 }, 0.1)
        .from(".r-row", { x: 60, autoAlpha: 0, duration: 1, stagger: 0.07 }, 0.2)
        .fromTo(".cand", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.04 }, 0.5)
        .fromTo(".match", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, stagger: 0.08 }, 0.9);

      gsap.fromTo(
        ".swap-a",
        { stroke: "#c8f23d" },
        { stroke: "#ff6a2b", duration: 1.6, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 2.2 },
      );
      gsap.fromTo(
        ".swap-b",
        { stroke: "#ff6a2b" },
        { stroke: "#c8f23d", duration: 1.6, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 2.2 },
      );
      gsap.to(".l-col", { y: 14, duration: 4.5, ease: "sine.inOut", repeat: -1, yoyo: true });
      gsap.to(".r-col", { y: -14, duration: 5.2, ease: "sine.inOut", repeat: -1, yoyo: true });

      const lx = gsap.quickTo(".l-col-x", "x", { duration: 1.2, ease: "power3.out" });
      const rx = gsap.quickTo(".r-col-x", "x", { duration: 1.2, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const k = e.clientX / window.innerWidth - 0.5;
        lx(-k * 26);
        rx(k * 26);
      };
      window.addEventListener("pointermove", move);
      return () => window.removeEventListener("pointermove", move);
    },
    { scope: root },
  );

  return (
    <svg ref={root} viewBox="0 0 960 800" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: ROWS }, (_, a) =>
          [a - 1, a, a + 1]
            .filter((b) => b >= 0 && b < ROWS)
            .map((b) => <path key={`c${a}-${b}`} className="cand" d={strand(a, b)} pathLength={1} strokeDasharray={1} stroke="var(--color-rule)" strokeWidth={2} />),
        )}
        {PAIRS.map(([a, b]) => {
          const swap = a !== b;
          return (
            <path
              key={`m${a}`}
              className={`match ${swap ? (a === 3 ? "swap-a" : "swap-b") : ""}`}
              d={strand(a, b)}
              pathLength={1}
              strokeDasharray={1}
              stroke={swap ? "var(--color-matched)" : "var(--color-ink-2)"}
              strokeOpacity={swap ? 1 : 0.55}
              strokeWidth={swap ? 7 : 3}
            />
          );
        })}
      </g>
      <g className="l-col"><g className="l-col-x">
        {ID.map((id, i) => (
          <g key={id} className="l-row">
            <rect x={LX} y={Y(i)} width={BW} height={52} fill="var(--color-paper-2)" stroke="var(--color-rule)" />
            <rect x={LX + BW - 6} y={Y(i)} width={6} height={52} fill={i === 3 || i === 4 ? "var(--color-rerouted)" : "var(--color-matched)"} />
            <text x={LX + 16} y={Y(i) + 32} className="figure" fontSize={17} fill="var(--color-ink-2)">TX-{id}</text>
          </g>
        ))}
      </g></g>
      <g className="r-col"><g className="r-col-x">
        {ID.map((id, i) => (
          <g key={id} className="r-row">
            <rect x={RX} y={Y(i)} width={BW} height={52} fill="var(--color-paper-2)" stroke="var(--color-rule)" />
            <rect x={RX} y={Y(i)} width={6} height={52} fill={i === 3 || i === 4 ? "var(--color-rerouted)" : "var(--color-matched)"} />
            <text x={RX + 22} y={Y(i) + 32} className="figure" fontSize={17} fill="var(--color-ink-2)">ST-{id}</text>
          </g>
        ))}
      </g></g>
    </svg>
  );
}
