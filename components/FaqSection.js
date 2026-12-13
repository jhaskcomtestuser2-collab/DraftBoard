"use client";

import { useState } from "react";

const FAQS = [
  {
    q: "How are documents and canvases linked together?",
    a: "Inside any document, open + Insert / to embed a live preview of any canvas board or add @doc/@canvas backlinks. Inside any canvas, click Send to doc to turn frames, sticky notes, and cards into a structured document outline.",
  },
  {
    q: "What formats can I export my work to?",
    a: "Documents export to genuine OOXML .docx, A4 PDF/Print, Markdown (.md), and HTML (.html). Canvases export to vector SVG and 2× PNG.",
  },
  {
    q: "How does sharing and access control work?",
    a: "You can create personal or organizational workspaces with owner/admin/editor/viewer roles, AND share any individual document or canvas by email with editor, commenter, or viewer permissions enforced directly by the API.",
  },
  {
    q: "What happens if I lose internet while writing?",
    a: "The document editor caches your latest edits locally in IndexedDB and automatically retries saving to MongoDB once your connection returns.",
  },
  {
    q: "Can I recover deleted files or previous edits?",
    a: "Yes. Deleting a file moves it to Trash where you can restore it anytime. Inside any document, open History to save named snapshots and restore an earlier version in one click.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="border-t border-border bg-surface py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            FAQ
          </p>
          <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Common questions
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Straight answers about how Draftboard stores, shares, and exports
            your work.
          </p>
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background lg:col-span-8">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="bg-surface">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground transition hover:bg-background/60"
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <span className="shrink-0 font-mono text-base font-normal text-muted">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen && (
                  <p className="px-5 pb-5 text-sm leading-[1.65] text-muted">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
