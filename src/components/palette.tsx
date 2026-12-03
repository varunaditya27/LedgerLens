"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const ITEMS = [
  { label: "How it works", hint: "Watch the algorithm fix a mistake", href: "/stage" },
  { label: "Workbench", hint: "Match a day of payments or your own files", href: "/workbench" },
  { label: "Experiments", hint: "Greedy against maximum, measured live", href: "/lab" },
  { label: "Presenter mode", hint: "The three and a half minute walkthrough", href: "/present" },
  { label: "Report", hint: "The full write-up", href: "/report" },
  { label: "Home", hint: "Back to the start", href: "/" },
  { label: "Source code", hint: "Opens GitHub", href: "https://github.com/varunaditya27/LedgerLens" },
];

export const OPEN_PALETTE = "ledgerlens:palette";

/** Ctrl or Cmd plus K opens a list of places to go; typing narrows it. */
export function Palette() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const shown = ITEMS.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(q.trim().toLowerCase()));

  const open = () => {
    setQ("");
    setAt(0);
    dialog.current?.showModal();
    input.current?.focus();
  };
  const go = (href: string) => {
    dialog.current?.close();
    if (href.startsWith("http")) window.open(href, "_blank", "noopener");
    else router.push(href);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    addEventListener("keydown", onKey);
    addEventListener(OPEN_PALETTE, open);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener(OPEN_PALETTE, open);
    };
  }, []);

  return (
    <dialog ref={dialog} className="palette" aria-label="Jump to a page" onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
      <input
        ref={input}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setAt(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setAt((n) => Math.min(shown.length - 1, n + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setAt((n) => Math.max(0, n - 1));
          } else if (e.key === "Enter" && shown[at]) go(shown[at].href);
        }}
        placeholder="Where to?"
        aria-label="Search pages"
        className="palette__input"
      />
      <ul role="listbox" className="palette__list">
        {shown.map((i, n) => (
          <li key={i.href} role="option" aria-selected={n === at}>
            <button onMouseEnter={() => setAt(n)} onClick={() => go(i.href)} aria-pressed={n === at} className="palette__row">
              <span className="font-semibold">{i.label}</span>
              <span className="text-sm opacity-70">{i.hint}</span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="px-5 py-6 text-sm opacity-70">Nothing called “{q}”.</li>}
      </ul>
    </dialog>
  );
}
