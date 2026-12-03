import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { ButtonLink } from "@/components/ui/button";
import { ReportRail, type Heading } from "@/components/pages/report-rail";

export const metadata = { title: "Report · LedgerLens", description: "The problem, the algorithm, the proof, the experiments and the limits." };

/** The report is the markdown file in the repository, rendered when the site is built. It is our own text, so it is not sanitised. */
export default function Page() {
  const md = readFileSync(join(process.cwd(), "docs/report.md"), "utf8")
    .replace(/<div align="center">|<\/div>/g, "")
    .replace(/^\s*# .*\n+.*\n/, "");
  const headings: Heading[] = [];
  const html = (marked.parse(md, { async: false }) as string).replace(/<h2>(.*?)<\/h2>/g, (_, t: string) => {
    const id = t.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    headings.push({ id, text: t.replace(/<[^>]+>/g, "").replace(/^\d+\.\s*/, "") });
    return `<h2 id="${id}">${t}</h2>`;
  });
  return (
    <main id="main" className="container pt-32">
      <h1 className="max-w-[12ch] text-[length:var(--text-display)] font-extrabold uppercase leading-[0.92] tracking-[var(--tracking-display)]">
        The <span className="hl in">report</span>
      </h1>
      <p className="mt-6 max-w-[40ch] text-[length:var(--text-lead)] text-ink-2">The problem, the algorithm and its proof, the experiments, and what this does not do.</p>
      <div className="mt-12 grid gap-16 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <article className="prose pb-8" dangerouslySetInnerHTML={{ __html: html }} />
        <ReportRail headings={headings} />
      </div>
      <div className="mt-8 flex flex-wrap gap-6">
        <ButtonLink href="/workbench" variant="solid">Try it on a day of payments</ButtonLink>
        <ButtonLink href="/lab">See the experiments</ButtonLink>
      </div>
    </main>
  );
}
