"use client";

import { useMemo, useState } from "react";
import { CANVAS_ELEMENTS, ELEMENT_CATEGORIES } from "../lib/canvasElements";
import { IconClose, IconSearch } from "./Icons";

function ElementMiniThumb({ el }) {
  if (el.symbol) {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-lg">
        {el.symbol}
      </div>
    );
  }
  if (el.nodeType === "circle") {
    return (
      <span
        className="h-9 w-9 rounded-full border-2"
        style={{ backgroundColor: el.fill, borderColor: el.stroke }}
      />
    );
  }
  if (el.nodeType === "diamond") {
    return (
      <span
        className="h-7 w-7 rotate-45 border-2"
        style={{ backgroundColor: el.fill, borderColor: el.stroke }}
      />
    );
  }
  if (el.nodeType === "triangle") {
    return (
      <svg viewBox="0 0 36 32" className="h-8 w-9">
        <polygon points="18,2 34,30 2,30" fill={el.fill} stroke={el.stroke} strokeWidth="2.5" />
      </svg>
    );
  }
  return (
    <span
      className="h-8 w-11 border-2"
      style={{
        backgroundColor: el.fill === "transparent" ? "#f8f7f4" : el.fill,
        borderColor: el.stroke === "transparent" ? "#94a3b8" : el.stroke,
        borderRadius: `${Math.min(12, Math.round((el.borderRadius || 8) / 2))}px`,
      }}
    />
  );
}

export default function CanvasElementsSidebar({ open, onClose, onAddElement }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CANVAS_ELEMENTS.filter((el) => {
      if (category !== "All" && el.category !== category) return false;
      if (q && !el.name.toLowerCase().includes(q) && !el.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, query]);

  if (!open) return null;

  return (
    <aside className="z-20 flex w-64 shrink-0 flex-col border-r border-border bg-surface/95 backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
        <div>
          <p className="text-xs font-semibold text-foreground">Elements</p>
          <p className="font-mono text-[10px] text-muted">
            {filtered.length} of {CANVAS_ELEMENTS.length} items
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-muted hover:bg-surface-muted hover:text-foreground"
          aria-label="Close elements sidebar"
        >
          <IconClose className="h-4 w-4" />
        </button>
      </div>

      {/* Search */}
      <div className="border-b border-border p-2.5">
        <div className="relative">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${CANVAS_ELEMENTS.length} elements…`}
            className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-accent"
          />
        </div>

        {/* Category Pills */}
        <div className="mt-2 flex flex-wrap gap-1">
          {ELEMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                category === cat
                  ? "bg-foreground text-white"
                  : "bg-surface-muted/80 text-muted hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Element Grid */}
      <div className="flex-1 overflow-y-auto p-2.5">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted">No matching elements</p>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {filtered.map((el) => (
              <button
                key={el.id}
                type="button"
                onClick={() => onAddElement(el)}
                title={`Click to add ${el.name}`}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background p-2 text-center transition hover:border-accent hover:bg-accent-soft/40"
              >
                <div className="flex h-11 items-center justify-center">
                  <ElementMiniThumb el={el} />
                </div>
                <span className="w-full truncate text-[10px] font-medium text-foreground">
                  {el.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
