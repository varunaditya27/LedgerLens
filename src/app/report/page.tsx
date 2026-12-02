import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Report · LedgerLens", description: "The problem, the algorithm, the proof, the experiments and the limits." };

/** The report is the markdown file in the repository, rendered when the site is built. It is our own text, so it is not sanitised. */
export default function Page() {
  const md = readFileSync(join(process.cwd(), "docs/report.md"), "utf8")
    .replace(/<div align="center">|<\/div>/g, "")
    .replace(/^# .*\n+.*\n/, "");
  const html = marked.parse(md, { async: false }) as string;
  return (
    <main id="main" className="container pt-32">
      <h1 className="max-w-[12ch] text-[length:var(--text-display)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]">
        The <span className="hl in">report</span>
      </h1>
      <p className="mt-6 max-w-[40ch] text-[length:var(--text-lead)] text-ink-2">The problem, the algorithm and its proof, the experiments, and what this does not do.</p>
      <article className="prose mt-12 pb-8" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="mt-8 flex flex-wrap gap-6">
        <ButtonLink href="/workbench" variant="solid">Try it on a day of payments</ButtonLink>
        <ButtonLink href="/lab">See the experiments</ButtonLink>
      </div>
    </main>
  );
}
