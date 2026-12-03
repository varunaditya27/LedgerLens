"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_PALETTE } from "./palette";

const TABS = [
  { href: "/stage", label: "How it works", short: "Demo" },
  { href: "/workbench", label: "Workbench", short: "Workbench" },
  { href: "/lab", label: "Experiments", short: "Lab" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-sticky-nav)]">
      <div className="container flex items-start justify-between">
        <Link href="/" className="pointer-events-auto mt-4 flex items-center gap-3 bg-paper py-2 pr-5" aria-label="LedgerLens home">
          <Image src="/mark.svg" alt="" width={36} height={36} priority />
          <span className="numeral hidden text-3xl sm:inline">
            LEDGER<span className="text-accent">LENS</span>
          </span>
        </Link>
        <div className="flex items-start gap-8">
        <nav className="pointer-events-auto flex pl-3" aria-label="Pages">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className="tab" aria-current={path === t.href ? "page" : undefined}>
              <span className="hidden sm:inline">{t.label}</span>
              <span className="sm:hidden">{t.short}</span>
            </Link>
          ))}
        </nav>
        <button type="button" onClick={() => dispatchEvent(new Event(OPEN_PALETTE))} className="pointer-events-auto mt-4 hidden items-center gap-2 bg-paper px-3 py-2 text-sm text-ink-2 hover:text-ink lg:flex" aria-label="Jump to a page">
          Jump to <kbd>Ctrl</kbd><kbd>K</kbd>
        </button>
        </div>
      </div>
    </header>
  );
}
