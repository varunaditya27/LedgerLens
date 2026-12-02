import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "outline" | "solid" | "small";
const cls = (v: Variant) => `btn ${v === "solid" ? "btn--solid" : v === "small" ? "btn--small" : ""}`;

export function ButtonLink({ href, variant = "outline", children }: { href: string; variant?: Variant; children: ReactNode }) {
  return (
    <Link href={href} className={cls(variant)}>
      {children}
    </Link>
  );
}

/** `loading` keeps the label, shows a spinner and blocks repeat clicks without looking disabled. */
export function Button({ variant = "outline", loading = false, className = "", children, onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button {...rest} className={`${cls(variant)} ${className}`} aria-busy={loading || undefined} onClick={loading ? undefined : onClick}>
      <span className="spin" aria-hidden="true" />
      {children}
    </button>
  );
}
