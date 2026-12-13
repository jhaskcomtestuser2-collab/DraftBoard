"use client";

import { useEffect, useRef, useState } from "react";
import { IconCheck } from "./Icons";

const STYLE_GROUPS = [
  {
    label: "Basic",
    items: [
      { id: "p", name: "Paragraph", badge: "P", previewClass: "text-xs font-normal text-foreground" },
      { id: "title", name: "Title", badge: "T", previewClass: "text-base font-bold tracking-tight text-foreground" },
      { id: "subtitle", name: "Subtitle", badge: "S", previewClass: "text-xs font-medium text-muted" },
      { id: "lead", name: "Lead text", badge: "L", previewClass: "text-[13px] font-normal text-foreground/90" },
    ],
  },
  {
    label: "Headings",
    items: [
      { id: "h1", name: "Heading 1", badge: "H1", previewClass: "text-[15px] font-bold text-foreground" },
      { id: "h2", name: "Heading 2", badge: "H2", previewClass: "text-[14px] font-semibold text-foreground" },
      { id: "h3", name: "Heading 3", badge: "H3", previewClass: "text-[13px] font-semibold text-foreground" },
      { id: "h4", name: "Heading 4", badge: "H4", previewClass: "text-xs font-semibold text-foreground" },
      { id: "h5", name: "Heading 5", badge: "H5", previewClass: "text-[11px] font-semibold text-foreground/90" },
      { id: "h6", name: "Heading 6", badge: "H6", previewClass: "text-[10px] font-semibold uppercase tracking-wider text-muted" },
    ],
  },
  {
    label: "Lists",
    items: [
      { id: "bulletList", name: "Bullet list", badge: "•", previewClass: "text-xs font-medium text-foreground" },
      { id: "orderedList", name: "Numbered list", badge: "1.", previewClass: "text-xs font-medium text-foreground" },
      { id: "taskList", name: "Checklist", badge: "✓", previewClass: "text-xs font-medium text-foreground" },
    ],
  },
  {
    label: "Blocks",
    items: [
      { id: "blockquote", name: "Quote", badge: "❝", previewClass: "text-xs italic text-foreground/85" },
      { id: "codeBlock", name: "Code block", badge: "</>", previewClass: "font-mono text-[11px] text-foreground" },
      { id: "callout", name: "Callout box", badge: "!", previewClass: "text-xs font-medium text-violet-700" },
      { id: "divider", name: "Divider line", badge: "—", previewClass: "text-xs font-medium text-muted" },
    ],
  },
];

const ALL_ITEMS = STYLE_GROUPS.flatMap((g) => g.items);

export default function TextStyleDropdown({ value = "p", onSelect }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = ALL_ITEMS.find((i) => i.id === value) || ALL_ITEMS[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Text style"
        aria-expanded={open}
        className={`flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
          open
            ? "border-accent/50 bg-accent-soft/40 text-accent"
            : "border-border bg-surface text-foreground hover:bg-surface-muted/70"
        }`}
      >
        <span className="max-w-[92px] truncate">{current.name}</span>
        <svg
          viewBox="0 0 12 12"
          fill="none"
          className={`h-3 w-3 shrink-0 text-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div
          className="absolute left-0 top-full z-40 mt-1.5 w-60 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
          role="menu"
        >
          <div className="max-h-[380px] overflow-y-auto overscroll-contain p-1.5">
            {STYLE_GROUPS.map((group, gi) => (
              <div
                key={group.label}
                className={gi > 0 ? "mt-1 border-t border-border/70 pt-1.5" : ""}
              >
                <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = item.id === value;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelect?.(item.id);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition-colors ${
                          active
                            ? "bg-accent-soft/70 text-accent"
                            : "text-foreground hover:bg-surface-muted/80"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-semibold ${
                              active
                                ? "border-accent/30 bg-surface text-accent"
                                : "border-border/80 bg-background text-muted"
                            }`}
                          >
                            {item.badge}
                          </span>
                          <span className={`truncate ${item.previewClass}`}>
                            {item.name}
                          </span>
                        </div>
                        {active && (
                          <IconCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
