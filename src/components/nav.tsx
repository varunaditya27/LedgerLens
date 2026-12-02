"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Stage" },
  { href: "/workbench", label: "Workbench" },
  { href: "/lab", label: "Lab" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="flex items-center justify-between px-5 py-4 sm:px-8">
      <Link href="/" className="flex items-center gap-3" aria-label="LedgerLens home">
        <Image src="/mark.svg" alt="" width={30} height={30} priority />
        <span className="num text-2xl">
          LEDGER<span className="text-lime">LENS</span>
        </span>
      </Link>
      <nav className="mono flex gap-1 text-sm">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={path === l.href ? "page" : undefined}
            className="px-3 py-1.5 text-dim transition-colors hover:text-paper aria-[current=page]:bg-paper aria-[current=page]:text-ink"
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
