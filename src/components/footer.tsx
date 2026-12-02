import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-[var(--section-gap)] border-t border-rule">
      <div className="container flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 py-10 text-ink-2">
        <p>LedgerLens is open source under the MIT licence.</p>
        <nav className="flex flex-wrap gap-x-8 gap-y-2" aria-label="Footer">
          <Link href="/stage">How it works</Link>
          <Link href="/workbench">Workbench</Link>
          <Link href="/lab">Experiments</Link>
          <a href="https://github.com/varunaditya27/LedgerLens/blob/main/docs/report.md">Report</a>
          <a href="https://github.com/varunaditya27/LedgerLens">Source code</a>
        </nav>
      </div>
    </footer>
  );
}
