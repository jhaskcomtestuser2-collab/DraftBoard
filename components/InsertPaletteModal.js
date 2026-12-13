"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IconCanvas, IconClose, IconDoc, IconSearch } from "./Icons";

const TABS = [
  { id: "all", label: "All" },
  { id: "blocks", label: "Blocks" },
  { id: "canvas", label: "Canvas" },
  { id: "links", label: "Backlinks" },
];

export default function InsertPaletteModal({
  open,
  onClose,
  editor,
  allFiles = [],
  onEmbedCanvas,
  onInsertMention,
  onInsertDateStamp,
  onInsertCallout,
}) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const id = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [open, onClose]);

  const blocks = useMemo(
    () => [
      {
        id: "h1",
        glyph: "H1",
        badgeClass: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        title: "Heading 1",
        desc: "Large section title",
        hint: "/h1",
        action: () => editor?.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        id: "h2",
        glyph: "H2",
        badgeClass: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
        title: "Heading 2",
        desc: "Medium subheading",
        hint: "/h2",
        action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        id: "table",
        glyph: "⊞",
        badgeClass: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
        title: "Table (3×3)",
        desc: "Structured grid with header",
        hint: "/table",
        action: () =>
          editor
            ?.chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run(),
      },
      {
        id: "checklist",
        glyph: "✓",
        badgeClass: "bg-teal-500/10 text-teal-600 border-teal-500/20",
        title: "Checklist",
        desc: "Trackable to-do items",
        hint: "/todo",
        action: () => editor?.chain().focus().toggleTaskList().run(),
      },
      {
        id: "code",
        glyph: "</>",
        badgeClass: "bg-slate-500/10 text-slate-700 border-slate-500/20",
        title: "Code block",
        desc: "Monospace snippet",
        hint: "/code",
        action: () => editor?.chain().focus().toggleCodeBlock().run(),
      },
      {
        id: "quote",
        glyph: "❝",
        badgeClass: "bg-amber-500/10 text-amber-700 border-amber-500/20",
        title: "Quote",
        desc: "Highlighted pull quote",
        hint: "/quote",
        action: () => editor?.chain().focus().toggleBlockquote().run(),
      },
      {
        id: "callout",
        glyph: "!",
        badgeClass: "bg-violet-500/10 text-violet-600 border-violet-500/20",
        title: "Callout note",
        desc: "Important info or tip",
        hint: "/callout",
        action: () => onInsertCallout?.(),
      },
      {
        id: "page",
        glyph: "▭",
        badgeClass: "bg-sky-500/10 text-sky-600 border-sky-500/20",
        title: "Page break",
        desc: "Start a new A4 sheet",
        hint: "/page",
        action: () => editor?.chain().focus().insertPageBreak().run(),
      },
      {
        id: "divider",
        glyph: "—",
        badgeClass: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
        title: "Divider line",
        desc: "Horizontal separator",
        hint: "/hr",
        action: () => editor?.chain().focus().setHorizontalRule().run(),
      },
      {
        id: "date",
        glyph: "D",
        badgeClass: "bg-rose-500/10 text-rose-600 border-rose-500/20",
        title: "Date stamp",
        desc: "Insert today's date",
        hint: "/date",
        action: () => onInsertDateStamp?.(),
      },
    ],
    [editor, onInsertCallout, onInsertDateStamp]
  );

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filteredBlocks = blocks.filter(
    (b) =>
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.desc.toLowerCase().includes(q) ||
      b.hint.toLowerCase().includes(q)
  );
  const canvases = allFiles
    .filter((f) => f.type === "canvas")
    .filter((c) => !q || (c.title || "").toLowerCase().includes(q));
  const links = allFiles.filter(
    (f) => !q || (f.title || "").toLowerCase().includes(q)
  );

  const showBlocks = tab === "all" || tab === "blocks";
  const showCanvas = tab === "all" || tab === "canvas";
  const showLinks = tab === "all" || tab === "links";

  const handleClose = () => {
    setQuery("");
    setTab("all");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none bg-foreground/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Insert block, canvas, or backlink"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Search */}
        <div className="border-b border-border bg-surface/95 px-4 pt-4 pb-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Insert
              </h2>
              <p className="text-[11px] text-muted">
                Add formatted blocks, embed a live canvas, or @mention files
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close insert menu"
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>

          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blocks, /canvas, or @doc..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted outline-none transition-colors focus:border-accent"
            />
          </div>

          {/* Filter Pills */}
          <div className="mt-3 flex items-center gap-1.5">
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-foreground text-surface shadow-xs"
                      : "bg-surface-muted/70 text-muted hover:bg-surface-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
          {showBlocks && filteredBlocks.length > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
                Basic & Layout Blocks
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filteredBlocks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      b.action();
                      handleClose();
                    }}
                    className="group flex items-center gap-3 rounded-xl border border-border/80 bg-background/60 px-3 py-2.5 text-left transition-all hover:border-accent/40 hover:bg-accent-soft/40 hover:shadow-xs"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${b.badgeClass}`}
                    >
                      {b.glyph}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-foreground group-hover:text-accent">
                          {b.title}
                        </span>
                        <span className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[9px] text-muted">
                          {b.hint}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-muted">{b.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showCanvas && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Embed Live Canvas (/canvas)
                </p>
                <span className="text-[10px] text-muted">{canvases.length}</span>
              </div>
              {canvases.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background/50 px-3 py-4 text-center text-xs text-muted">
                  No matching canvases found.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {canvases.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onEmbedCanvas?.(c);
                        handleClose();
                      }}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-left transition-all hover:border-amber-500/40 hover:bg-amber-500/5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-600">
                          <IconCanvas className="h-4 w-4" />
                        </span>
                        <span className="truncate text-xs font-medium text-foreground">
                          {c.title}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[10px] font-medium text-muted transition-colors group-hover:border-amber-500/40 group-hover:text-amber-700">
                        Embed →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {showLinks && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Backlink (@doc / @canvas)
                </p>
                <span className="text-[10px] text-muted">{links.length}</span>
              </div>
              {links.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background/50 px-3 py-4 text-center text-xs text-muted">
                  No matching files found.
                </div>
              ) : (
                <div className="space-y-1">
                  {links.map((f) => {
                    const isCanvas = f.type === "canvas";
                    return (
                      <button
                        key={`link-${f.id}`}
                        type="button"
                        onClick={() => {
                          onInsertMention?.(f);
                          handleClose();
                        }}
                        className="group flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-surface-muted/80"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                              isCanvas
                                ? "border-amber-500/20 bg-amber-500/10 text-amber-600"
                                : "border-blue-500/20 bg-blue-500/10 text-blue-600"
                            }`}
                          >
                            {isCanvas ? (
                              <IconCanvas className="h-3.5 w-3.5" />
                            ) : (
                              <IconDoc className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="truncate text-xs font-medium text-foreground">
                            {f.title}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                            isCanvas
                              ? "bg-amber-500/10 text-amber-700"
                              : "bg-blue-500/10 text-blue-700"
                          }`}
                        >
                          @{isCanvas ? "canvas" : "doc"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border bg-surface-muted/30 px-4 py-2 text-[11px] text-muted">
          <span>Tip: press Ctrl+/ anytime to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
