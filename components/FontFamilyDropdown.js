"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EDITOR_FONT_CATEGORIES,
  EDITOR_FONTS,
  loadGoogleFont,
} from "../lib/editorFonts";
import { IconCheck, IconSearch } from "./Icons";

const SHORT_LABELS = {
  "Sans Serif": "Sans",
  Serif: "Serif",
  Display: "Display",
  Handwriting: "Script",
  Monospace: "Mono",
};

export default function FontFamilyDropdown({ onSelect }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(EDITOR_FONTS[0]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const rootRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => searchRef.current?.focus(), 30);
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
      clearTimeout(t);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cats =
      category === "All" ? EDITOR_FONT_CATEGORIES : [category];
    return cats
      .map((cat) => ({
        label: cat,
        fonts: EDITOR_FONTS.filter(
          (f) =>
            f.category === cat &&
            (!q ||
              f.label.toLowerCase().includes(q) ||
              f.category.toLowerCase().includes(q))
        ),
      }))
      .filter((g) => g.fonts.length > 0);
  }, [query, category]);

  return (
    <div ref={rootRef} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Font family"
        aria-expanded={open}
        className={`flex h-7 max-w-[152px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
          open
            ? "border-accent/50 bg-accent-soft/40 text-accent"
            : "border-border bg-surface text-foreground hover:bg-surface-muted/70"
        }`}
      >
        <span
          className="truncate"
          style={{ fontFamily: selected.value }}
        >
          {selected.label}
        </span>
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
          className="absolute left-0 top-full z-40 mt-1.5 flex w-72 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
          role="menu"
        >
          {/* Search + Category Pills */}
          <div className="border-b border-border/80 bg-surface p-2.5">
            <div className="relative">
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${EDITOR_FONTS.length} fonts...`}
                className="w-full rounded-xl border border-border bg-background py-1.5 pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-1">
              {["All", ...EDITOR_FONT_CATEGORIES].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      active
                        ? "bg-foreground text-surface"
                        : "bg-surface-muted/70 text-muted hover:bg-surface-muted hover:text-foreground"
                    }`}
                  >
                    {SHORT_LABELS[cat] || cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font List */}
          <div className="max-h-[340px] overflow-y-auto overscroll-contain p-1.5">
            {filteredGroups.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">
                No fonts match &ldquo;{query}&rdquo;
              </p>
            ) : (
              filteredGroups.map((group, gi) => (
                <div
                  key={group.label}
                  className={
                    gi > 0 ? "mt-1.5 border-t border-border/70 pt-1.5" : ""
                  }
                >
                  <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    {group.label} · {group.fonts.length}
                  </p>
                  <div className="space-y-0.5">
                    {group.fonts.map((font) => {
                      const active = selected.label === font.label;
                      return (
                        <button
                          key={font.label}
                          type="button"
                          role="menuitem"
                          onMouseEnter={() => loadGoogleFont(font.value)}
                          onClick={() => {
                            loadGoogleFont(font.value);
                            setSelected(font);
                            onSelect?.(font.value);
                            setOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors ${
                            active
                              ? "bg-accent-soft/70 text-accent"
                              : "text-foreground hover:bg-surface-muted/80"
                          }`}
                        >
                          <span
                            className="truncate text-[13px]"
                            style={{ fontFamily: font.value }}
                          >
                            {font.label}
                          </span>
                          {active ? (
                            <IconCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
                          ) : (
                            <span
                              className="shrink-0 text-[11px] text-muted"
                              style={{ fontFamily: font.value }}
                            >
                              Aa
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
