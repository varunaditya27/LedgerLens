"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/stage", label: "Stage" },
  { href: "/workbench", label: "Workbench" },
  { href: "/lab", label: "Lab" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-[var(--z-sticky-nav)] bg-gradient-to-b from-paper via-paper/80 to-transparent">
      <div className="container flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-3" aria-label="LedgerLens home">
          <Image src="/mark.svg" alt="" width={32} height={32} priority />
          <span className="numeral hidden text-3xl sm:inline">
            LEDGER<span className="text-accent">LENS</span>
          </span>
        </Link>
        <nav className="flex gap-4 text-sm sm:gap-7">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className="relative py-1 text-ink-2 no-underline transition-colors duration-[var(--dur-short)] hover:text-ink aria-[current=page]:text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-[var(--dur-long)] after:ease-[var(--ease-out)] hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
