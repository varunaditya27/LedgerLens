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

export function Button({ variant = "outline", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...rest} className={`${cls(variant)} ${className}`} />;
}
