"use client";

import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="container grid min-h-[78svh] items-center pt-28">
      <div role="alert">
        <p className="numeral text-[clamp(7rem,18vw,16rem)] text-lost">Oops</p>
        <p className="hand mt-6 text-[length:var(--text-3xl)] text-accent">Something broke while drawing this page.</p>
        <p className="mt-4 max-w-[46ch] text-[length:var(--text-lead)] text-ink-2">Your files never leave your browser, so nothing was lost. Trying again usually works.</p>
        {error.digest && <p className="figure mt-3 text-sm text-muted">Error code {error.digest}</p>}
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-5">
          <Button variant="solid" onClick={reset}>Try again</Button>
          <ButtonLink href="/">Go home</ButtonLink>
        </div>
      </div>
    </main>
  );
}
