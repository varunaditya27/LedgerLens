/** What the pixel field looks like while the first result is still being computed. */
export function PixelSkeleton() {
  return <div className="skeleton h-64 w-full" role="status" aria-label="Matching in progress" style={{ maskImage: "repeating-linear-gradient(90deg, var(--color-ink) 0 9px, transparent 9px 11px), repeating-linear-gradient(0deg, var(--color-ink) 0 9px, transparent 9px 11px)", maskComposite: "intersect", WebkitMaskComposite: "source-in" }} />;
}
