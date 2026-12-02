import { Reveal, Split } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { HeroStage } from "./hero-stage";

export function Hero() {
  return (
    <section className="container grid min-h-[100svh] items-center gap-12 pb-12 pt-28 lg:grid-cols-[5fr_7fr] lg:gap-16">
      <div>
        <Split as="h1" text="Match every payment to its {bank record.}" className="text-[length:var(--text-headline)] font-extrabold uppercase leading-[0.9] tracking-[var(--tracking-display)]" />
        <Reveal i={6} className="mt-8 max-w-[30ch] text-[length:var(--text-lead)] text-ink-2">
          Upload two files. See what the bank paid and what it didn’t.
        </Reveal>
        <Reveal i={8} className="mt-12 flex flex-wrap gap-x-6 gap-y-5">
          <ButtonLink href="/stage" variant="solid">See how it works</ButtonLink>
          <ButtonLink href="/workbench">Try the workbench</ButtonLink>
        </Reveal>
      </div>
      <Reveal as="figure" i={3} className="m-0">
        <HeroStage />
      </Reveal>
    </section>
  );
}
