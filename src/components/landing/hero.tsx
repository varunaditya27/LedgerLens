import { ButtonLink } from "@/components/ui/button";
import { Reveal, Split } from "@/components/motion/reveal";
import { HeroArt } from "./hero-art";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden">
      <div className="absolute inset-y-0 right-0 -z-10 w-full opacity-80 lg:w-[64%]" style={{ maskImage: "linear-gradient(to right, transparent 0%, black 38%)" }}>
        <HeroArt />
      </div>
      <div className="container pt-24">
        <Split as="h1" text="Every payment finds its record." className="max-w-[9ch] text-[length:var(--text-hero)] font-extrabold uppercase leading-[0.84] tracking-[var(--tracking-display)] lg:max-w-[10ch]" />
        <Reveal i={6} className="mt-8 max-w-[34ch] text-[length:var(--text-lead)] text-ink-2">
          It matches payments to bank records and says which matches are certain.
        </Reveal>
        <Reveal i={8} className="mt-10 flex flex-wrap gap-4">
          <ButtonLink href="/stage" variant="solid">Watch it work</ButtonLink>
          <ButtonLink href="/workbench">Open the workbench</ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
