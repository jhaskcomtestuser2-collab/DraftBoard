"use client";

import { useEffect, useRef, useState } from "react";
import { IconCheck } from "./Icons";

const FONT_SIZE_PRESETS = [
  8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  18, 19, 20, 22, 24, 26, 28, 30, 32, 36,
  40, 44, 48, 54, 60, 66, 72, 84, 96,
];

const LINE_HEIGHT_PRESETS = [
  { value: "1.0", label: "Tight", gap: 2 },
  { value: "1.15", label: "Snug", gap: 3 },
  { value: "1.35", label: "Normal", gap: 4 },
  { value: "1.5", label: "Relaxed", gap: 5 },
  { value: "1.75", label: "Loose", gap: 6 },
  { value: "2.0", label: "Double", gap: 7 },
  { value: "2.5", label: "Spacious", gap: 8 },
];

function usePopoverDismiss(open, setOpen, rootRef) {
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
  }, [open, setOpen, rootRef]);
}

export function FontSizeDropdown({ onSelect }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(15);
  const [custom, setCustom] = useState("15");
  const rootRef = useRef(null);
  usePopoverDismiss(open, setOpen, rootRef);

  const applySize = (num) => {
    const clamped = Math.max(6, Math.min(200, Math.round(num)));
    if (!Number.isFinite(clamped)) return;
    setSelected(clamped);
    setCustom(String(clamped));
    onSelect?.(`${clamped}px`);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative hidden md:block">
      <button
        type="button"
        onClick={() => {
          setCustom(String(selected));
          setOpen((v) => !v);
        }}
        aria-label="Font size"
        aria-expanded={open}
        className={`flex h-7 min-w-[54px] items-center justify-between gap-1 rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors ${
          open
            ? "border-accent/50 bg-accent-soft/40 text-accent"
            : "border-border bg-surface text-foreground hover:bg-surface-muted/70"
        }`}
      >
        <span>{selected}</span>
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
          className="absolute left-0 top-full z-40 mt-1.5 w-56 overflow-hidden rounded-2xl border border-border bg-surface p-2.5 shadow-xl"
          role="menu"
        >
          {/* Stepper + Custom Size */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applySize(Number(custom));
            }}
            className="mb-2.5 flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => applySize(selected - 1)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-sm font-medium text-foreground hover:bg-surface-muted"
              title="Decrease size"
            >
              −
            </button>
            <input
              type="number"
              min={6}
              max={200}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              aria-label="Custom font size"
              className="h-7 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-center text-xs font-medium tabular-nums text-foreground outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => applySize(selected + 1)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-sm font-medium text-foreground hover:bg-surface-muted"
              title="Increase size"
            >
              +
            </button>
          </form>

          {/* Compact 4-column preset grid (zero ugly scrollbar) */}
          <p className="mb-1.5 px-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
            Sizes (px)
          </p>
          <div className="grid grid-cols-4 gap-1">
            {FONT_SIZE_PRESETS.map((size) => {
              const active = size === selected;
              return (
                <button
                  key={size}
                  type="button"
                  role="menuitem"
                  onClick={() => applySize(size)}
                  className={`rounded-lg py-1.5 text-center text-xs font-medium tabular-nums transition-colors ${
                    active
                      ? "bg-accent text-white shadow-xs"
                      : "bg-background/70 text-foreground hover:bg-surface-muted"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function LineHeightDropdown({ onSelect }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("1.5");
  const rootRef = useRef(null);
  usePopoverDismiss(open, setOpen, rootRef);

  return (
    <div ref={rootRef} className="relative hidden lg:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Line spacing"
        aria-expanded={open}
        title="Line spacing"
        className={`flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors ${
          open
            ? "border-accent/50 bg-accent-soft/40 text-accent"
            : "border-border bg-surface text-foreground hover:bg-surface-muted/70"
        }`}
      >
        <span className="text-[11px] text-muted">↕</span>
        <span>{selected}</span>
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
          className="absolute left-0 top-full z-40 mt-1.5 w-48 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-xl"
          role="menu"
        >
          <p className="px-2 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
            Line spacing
          </p>
          <div className="space-y-0.5">
            {LINE_HEIGHT_PRESETS.map((preset) => {
              const active = preset.value === selected;
              return (
                <button
                  key={preset.value}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setSelected(preset.value);
                    onSelect?.(preset.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors ${
                    active
                      ? "bg-accent-soft/70 text-accent"
                      : "text-foreground hover:bg-surface-muted/80"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-6 w-5 flex-col items-center justify-center"
                      style={{ gap: `${preset.gap * 0.65}px` }}
                      aria-hidden="true"
                    >
                      <span
                        className={`h-[1.5px] w-3.5 rounded-full ${
                          active ? "bg-accent" : "bg-muted/70"
                        }`}
                      />
                      <span
                        className={`h-[1.5px] w-3.5 rounded-full ${
                          active ? "bg-accent" : "bg-muted/70"
                        }`}
                      />
                      <span
                        className={`h-[1.5px] w-2.5 self-start rounded-full ${
                          active ? "bg-accent" : "bg-muted/70"
                        }`}
                      />
                    </span>
                    <span className="text-xs font-medium">{preset.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-muted">
                      {preset.value}
                    </span>
                    {active && (
                      <IconCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
