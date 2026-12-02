"use client";

export function Range({
  label,
  value,
  min = 0,
  max,
  step = 0.01,
  format = (v: number) => `${Math.round(v * 100)}%`,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 text-sm text-ink-2">
        {label}
        <span className="figure shrink-0 text-ink">{format(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="range mt-2" style={{ "--p": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} />
    </label>
  );
}
