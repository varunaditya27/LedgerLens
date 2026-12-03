"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";

const CELL = 9;
const GAP = 2;
const STEP = CELL + GAP;
/** Radius of the flashlight that follows the pointer, in pixels. */
const BEAM = 120;

export interface Cell {
  color: string;
  dim?: boolean;
}

/** One square per record, on a canvas. A wave sweeps across whenever the data changes. */
export function PixelField({
  cells,
  epoch,
  selected,
  onHover,
  onPick,
}: {
  cells: Cell[];
  epoch: string;
  selected: number | null;
  onHover: (i: number | null) => void;
  onPick: (i: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const hover = useRef<number | null>(null);
  const beam = useRef<{ x: number; y: number } | null>(null);
  const born = useRef(0);
  const raf = useRef(0);
  const cols = Math.max(1, Math.floor((width + GAP) / STEP));
  const height = Math.ceil(cells.length / cols) * STEP;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const paint = useCallback(
    (now: number) => {
      const c = canvas.current;
      if (!c || !width) return false;
      const dpr = window.devicePixelRatio || 1;
      if (c.width !== Math.round(width * dpr) || c.height !== Math.round(height * dpr)) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }
      const g = c.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, width, height);
      const elapsed = now - born.current;
      let live = false;
      cells.forEach((cell, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const k = Math.min(1, Math.max(0, (elapsed - col * 5 - row * 9) / 280));
        if (k < 1) live = true;
        const eased = 1 - (1 - k) ** 3;
        const s = CELL * (0.35 + 0.65 * eased);
        let lit = 1;
        if (beam.current) {
          const d = Math.hypot(col * STEP + CELL / 2 - beam.current.x, row * STEP + CELL / 2 - beam.current.y);
          lit = 0.3 + 0.7 * Math.max(0, 1 - d / BEAM) ** 1.5;
        }
        g.globalAlpha = (cell.dim ? 0.14 : 1) * eased * lit;
        g.fillStyle = cell.color;
        g.fillRect(col * STEP + (CELL - s) / 2, row * STEP + (CELL - s) / 2, s, s);
      });
      g.globalAlpha = 1;
      const lens = hover.current;
      if (lens !== null && cells[lens]) {
        const x = (lens % cols) * STEP + CELL / 2;
        const y = Math.floor(lens / cols) * STEP + CELL / 2;
        g.fillStyle = cells[lens].color;
        g.strokeStyle = BRAND.paper;
        g.lineWidth = 2;
        g.fillRect(x - 9, y - 9, 18, 18);
        g.strokeRect(x - 9, y - 9, 18, 18);
      }
      if (selected !== null) {
        g.strokeStyle = BRAND.paper;
        g.lineWidth = 2;
        g.strokeRect((selected % cols) * STEP - 3, Math.floor(selected / cols) * STEP - 3, CELL + 6, CELL + 6);
      }
      return live;
    },
    [cells, cols, width, height, selected],
  );

  useEffect(() => {
    born.current = performance.now();
  }, [epoch, cols]);

  useEffect(() => {
    const loop = (t: number) => {
      if (paint(t)) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [paint, epoch]);

  const at = (e: React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const col = Math.floor((e.clientX - r.left) / STEP);
    const i = Math.floor((e.clientY - r.top) / STEP) * cols + col;
    return col >= 0 && col < cols && i >= 0 && i < cells.length ? i : null;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const here = hover.current ?? selected ?? -1;
    const jump: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, PageDown: cols * 8, PageUp: -cols * 8 };
    let next: number | null = null;
    if (e.key in jump) next = Math.min(cells.length - 1, Math.max(0, here + jump[e.key]));
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = cells.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (here >= 0) onPick(here);
      return;
    } else if (e.key === "Escape") {
      hover.current = null;
      onHover(null);
      paint(performance.now() + 1e6);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    hover.current = next;
    onHover(next);
    paint(performance.now() + 1e6);
  };

  return (
    <div
      ref={wrap}
      className="w-full"
      tabIndex={0}
      role="application"
      aria-roledescription="grid of records"
      aria-label="Records, one square each. Use the arrow keys to move, Enter to open one."
      onKeyDown={onKey}
    >
      <canvas
        ref={canvas}
        style={{ width, height, display: "block" }}
        aria-hidden="true"
        onMouseMove={(e) => {
          const r = canvas.current!.getBoundingClientRect();
          beam.current = { x: e.clientX - r.left, y: e.clientY - r.top };
          const i = at(e);
          if (i !== hover.current) {
            hover.current = i;
            onHover(i);
          }
          paint(performance.now() + 1e6);
        }}
        onMouseLeave={() => {
          beam.current = null;
          hover.current = null;
          onHover(null);
          paint(performance.now() + 1e6);
        }}
        onClick={(e) => {
          const i = at(e);
          if (i !== null) onPick(i);
        }}
      />
    </div>
  );
}
