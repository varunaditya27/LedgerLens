import Link from "next/link";

export function Footer() {
  return (
    <footer className="relative mt-[var(--section-gap)] overflow-hidden border-t border-rule">
      <div className="container flex flex-wrap items-baseline justify-between gap-6 py-8 text-sm text-ink-2">
        <p>Find the swap.</p>
        <nav className="flex gap-7">
          <Link href="/stage">Stage</Link>
          <Link href="/workbench">Workbench</Link>
          <Link href="/lab">Lab</Link>
          <a href="https://github.com/varunaditya27/LedgerLens/blob/main/docs/report.md">Report</a>
          <a href="https://github.com/varunaditya27/LedgerLens">Source</a>
        </nav>
      </div>
      <div aria-hidden="true" className="numeral -mb-[0.12em] select-none whitespace-nowrap text-center text-[clamp(4rem,18.4vw,22rem)] text-transparent [-webkit-text-stroke:2px_var(--color-ghost)]">
        LEDGERLENS
      </div>
    </footer>
  );
}
