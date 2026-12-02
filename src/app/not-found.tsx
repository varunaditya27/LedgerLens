import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Page not found · LedgerLens" };

export default function NotFound() {
  return (
    <main id="main" className="container grid min-h-[78svh] items-center pt-28">
      <div>
        <p className="numeral relative inline-block text-[clamp(8rem,22vw,20rem)]">
          404
          <svg className="absolute -inset-x-6 -inset-y-4 h-[calc(100%+2rem)] w-[calc(100%+3rem)]" viewBox="0 0 400 200" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <ellipse cx={200} cy={100} rx={192} ry={90} stroke="var(--color-lost)" strokeWidth={6} pathLength={1} className="pen-draw" transform="rotate(-2 200 100)" />
          </svg>
        </p>
        <p className="hand mt-8 text-[length:var(--text-3xl)] text-accent">This page isn’t in the ledger.</p>
        <p className="mt-4 max-w-[40ch] text-[length:var(--text-lead)] text-ink-2">The link may be old, or mistyped. These pages do exist:</p>
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-5">
          <ButtonLink href="/" variant="solid">Go home</ButtonLink>
          <ButtonLink href="/workbench">Open the workbench</ButtonLink>
          <ButtonLink href="/stage">See how it works</ButtonLink>
        </div>
      </div>
    </main>
  );
}
