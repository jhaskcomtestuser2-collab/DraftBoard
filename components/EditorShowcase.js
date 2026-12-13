"use client";

import { useState } from "react";

export default function EditorShowcase() {
  const [heading, setHeading] = useState("Product Brief: Autumn Release");
  const [body, setBody] = useState(
    "This brief aligns design, engineering, and marketing on the three milestones shipping next month. Every section supports headings, checklists, tables, drag-to-resize images, and inline comments — so decisions stay next to the context that produced them."
  );
  const [formats, setFormats] = useState({
    bold: false,
    italic: false,
    quote: false,
  });

  const toggleFormat = (key) => {
    setFormats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const wordCount = (heading + " " + body)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <section
      id="editor-showcase"
      className="scroll-mt-16 border-b border-border bg-surface py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 lg:pt-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              01 · Document editor
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-foreground">
              A4 writing built on ProseMirror.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.65] text-muted">
              Format headings H1–H6, insert resizable tables and images, search
              and replace across the document, and export cleanly to PDF or
              Word.
            </p>

            <dl className="mt-8 space-y-3 border-t border-border pt-6 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Layout</dt>
                <dd className="font-medium text-foreground">A4 Portrait &amp; Landscape</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Offline cache</dt>
                <dd className="font-medium text-foreground">IndexedDB + MongoDB</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Exports</dt>
                <dd className="font-medium text-foreground">PDF, DOCX, .md, .html</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-border bg-[#f6f5f2]">
              {/* Minimal Toolbar */}
              <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2">
                <div className="flex items-center gap-1">
                  {[
                    { key: "bold", label: "B", cls: "font-bold" },
                    { key: "italic", label: "I", cls: "italic font-serif" },
                    { key: "quote", label: "Quote", cls: "text-xs" },
                  ].map((btn) => {
                    const active = formats[btn.key];
                    return (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => toggleFormat(btn.key)}
                        className={`rounded px-2.5 py-1 text-xs transition ${btn.cls} ${
                          active
                            ? "bg-foreground text-white"
                            : "text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] text-muted">
                  {wordCount} words
                </span>
              </div>

              {/* Crisp Paper Sheet */}
              <div className="p-6 sm:p-10">
                <div className="mx-auto max-w-2xl rounded border border-border bg-surface p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-10">
                  <input
                    type="text"
                    value={heading}
                    onChange={(e) => setHeading(e.target.value)}
                    aria-label="Editable document title"
                    className="w-full bg-transparent text-2xl font-semibold tracking-[-0.02em] text-foreground outline-none"
                  />
                  <textarea
                    rows={5}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    aria-label="Editable document body"
                    className={`mt-4 w-full resize-none bg-transparent text-[15px] leading-[1.7] text-foreground/90 outline-none ${
                      formats.bold ? "font-semibold" : "font-normal"
                    } ${formats.italic ? "italic" : ""} ${
                      formats.quote
                        ? "border-l-2 border-accent pl-4 text-muted"
                        : ""
                    }`}
                  />
                  <p className="mt-6 border-t border-border pt-3 font-mono text-[10px] text-muted">
                    Try editing the text above directly
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
