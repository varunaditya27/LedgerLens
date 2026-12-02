import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

export const alt = "LedgerLens: every payment matched to its bank record";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: BRAND.ink, color: BRAND.paper, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 40, letterSpacing: 4, fontWeight: 800 }}>
          LEDGER<span style={{ color: BRAND.accent }}>LENS</span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 360, lineHeight: 0.8, fontWeight: 900, color: BRAND.accent }}>3</div>
          <div style={{ display: "flex", fontSize: 120, lineHeight: 0.9, fontWeight: 900, color: BRAND.muted, paddingBottom: 12 }}>of 3</div>
        </div>
        <div style={{ display: "flex", fontSize: 34, color: BRAND.muted }}>Greedy matching stops at 1. Maximum matching finds all.</div>
      </div>
    ),
    size,
  );
}
