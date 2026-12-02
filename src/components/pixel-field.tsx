"use client";

import { useEffect, useRef, useState } from "react";

const CELL = 9;
const GAP = 2;

export interface Cell {
  color: string;
  dim?: boolean;
}

/** One square per record. Canvas, because 10,000 DOM nodes would be the slow part of the whole app. */
export function PixelField({
  cells,
  selected,
  onHover,
  onPick,
}: {
  cells: Cell[];
  selected: number | null;
  onHover: (i: number | null) => void;
  onPick: (i: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const cols = Math.max(1, Math.floor((width + GAP) / (CELL + GAP)));
  const rows = Math.ceil(cells.length / cols);
  const height = rows * (CELL + GAP);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !width) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = width * dpr;
    c.height = height * dpr;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    g.clearRect(0, 0, width, height);
    cells.forEach((cell, i) => {
      g.globalAlpha = cell.dim ? 0.14 : 1;
      g.fillStyle = cell.color;
      g.fillRect((i % cols) * (CELL + GAP), Math.floor(i / cols) * (CELL + GAP), CELL, CELL);
    });
    g.globalAlpha = 1;
    if (selected !== null) {
      g.strokeStyle = "#e8efe9";
      g.lineWidth = 2;
      g.strokeRect((selected % cols) * (CELL + GAP) - 2, Math.floor(selected / cols) * (CELL + GAP) - 2, CELL + 4, CELL + 4);
    }
  }, [cells, cols, width, height, selected]);

  const at = (e: React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const col = Math.floor((e.clientX - r.left) / (CELL + GAP));
    const row = Math.floor((e.clientY - r.top) / (CELL + GAP));
    const i = row * cols + col;
    return col >= 0 && col < cols && i >= 0 && i < cells.length ? i : null;
  };

  return (
    <div ref={wrap} className="w-full">
      <canvas
        ref={canvas}
        style={{ width, height, cursor: "crosshair", display: "block" }}
        role="img"
        aria-label={`${cells.length} records, one square each, coloured by outcome. The list below has the same records as text.`}
        onMouseMove={(e) => onHover(at(e))}
        onMouseLeave={() => onHover(null)}
        onClick={(e) => {
          const i = at(e);
          if (i !== null) onPick(i);
        }}
      />
    </div>
  );
}
