"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CursorIcon,
  IconArrowRight,
  IconCanvas,
  IconDoc,
  IconLayers,
} from "./Icons";

const PREVIEW_MODES = [
  { id: "split", label: "Split", icon: IconLayers },
  { id: "doc", label: "Document", icon: IconDoc },
  { id: "canvas", label: "Canvas", icon: IconCanvas },
];

export default function HeroSection() {
  const [mode, setMode] = useState("split");

  return (
    <section className="border-b border-border bg-background pb-20 pt-16 sm:pt-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            Docs · Canvas · Databases · Tasks · Forms
          </p>

          <h1 className="mt-5 text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] text-foreground sm:text-[62px]">
            One calm workspace for writing, mapping, and tracking.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-[16px] leading-[1.6] text-muted sm:text-[17px]">
            Draft A4 specs with 70+ fonts, diagram on an infinite canvas, build
            Notion-style databases, track team tasks, and publish forms — all
            synced in real time.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/sign-up"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-white transition hover:bg-foreground/88 sm:w-auto"
            >
              Get started
              <IconArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/features"
              className="inline-flex w-full items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted/70 sm:w-auto"
            >
              View features
            </Link>
          </div>
        </div>

        {/* Crisp App Frame Preview */}
        <div className="mx-auto mt-14 max-w-5xl sm:mt-16">
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_40px_-16px_rgba(0,0,0,0.08)]">
            {/* App Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#f8f7f4] px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full border border-border bg-surface" />
                  <span className="h-2.5 w-2.5 rounded-full border border-border bg-surface" />
                  <span className="h-2.5 w-2.5 rounded-full border border-border bg-surface" />
                </div>
                <span className="hidden h-3.5 w-px bg-border sm:inline-block" />
                <span className="hidden font-mono text-[11px] text-muted sm:inline">
                  autumn-release / spec-and-architecture
                </span>
              </div>

              {/* View Mode Switcher */}
              <div
                className="inline-flex rounded-md border border-border bg-surface p-0.5"
                role="tablist"
                aria-label="Workspace preview mode"
              >
                {PREVIEW_MODES.map((tab) => {
                  const Icon = tab.icon;
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMode(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "bg-foreground text-white"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex -space-x-1.5">
                  {["M", "S", "J"].map((letter, idx) => (
                    <span
                      key={letter}
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full border border-surface text-[9px] font-semibold text-white ${
                        idx === 0
                          ? "bg-foreground"
                          : idx === 1
                            ? "bg-accent"
                            : "bg-[#6b6a65]"
                      }`}
                    >
                      {letter}
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[10px] text-muted">3 active</span>
              </div>
            </div>

            {/* App Body */}
            <div className="grid min-h-[420px] md:grid-cols-12">
              {/* Quiet Left Mini Sidebar */}
              <aside className="hidden border-r border-border bg-[#fbfbfa] p-4 md:col-span-2 md:block">
                <p className="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  Files
                </p>
                <div className="space-y-1 text-xs">
                  <div className="rounded-md bg-surface-muted px-2 py-1.5 font-medium text-foreground">
                    Launch Spec
                  </div>
                  <div className="px-2 py-1.5 text-muted">System Map</div>
                  <div className="px-2 py-1.5 text-muted">API Contract</div>
                  <div className="px-2 py-1.5 text-muted">Notes</div>
                </div>
                <p className="mb-2 mt-6 font-mono text-[10px] uppercase tracking-wider text-muted">
                  Access
                </p>
                <div className="space-y-1 px-2 text-[11px] text-muted">
                  <div>Maya · Editor</div>
                  <div>Sam · Viewer</div>
                </div>
              </aside>

              {/* Document Pane */}
              {(mode === "split" || mode === "doc") && (
                <div
                  className={`bg-surface p-7 sm:p-9 ${
                    mode === "split"
                      ? "border-b border-border md:col-span-5 md:border-b-0 md:border-r"
                      : "md:col-span-10"
                  }`}
                >
                  <div className={mode === "doc" ? "mx-auto max-w-2xl" : ""}>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      Document · A4 · Saved
                    </p>
                    <h2 className="mt-2.5 text-xl font-semibold tracking-[-0.02em] text-foreground">
                      Release 2.4 Architecture Brief
                    </h2>
                    <p className="mt-3 text-[13.5px] leading-[1.65] text-muted">
                      Every specification stays attached to the diagram it
                      describes. Inline comments, drag-to-resize images, and
                      versioned permissions live inside the same document.
                    </p>

                    <div className="mt-6 border-t border-border pt-4">
                      <p className="mb-2.5 text-[11px] font-medium text-foreground">
                        Open items
                      </p>
                      <div className="space-y-2 text-[12.5px]">
                        <div className="flex items-center gap-2.5 text-muted line-through">
                          <span className="h-3.5 w-3.5 rounded-[3px] border border-foreground bg-foreground" />
                          Finalize A4 margin presets and print CSS
                        </div>
                        <div className="flex items-center gap-2.5 text-muted line-through">
                          <span className="h-3.5 w-3.5 rounded-[3px] border border-foreground bg-foreground" />
                          Per-file share links with editor / viewer roles
                        </div>
                        <div className="flex items-center gap-2.5 text-foreground">
                          <span className="h-3.5 w-3.5 rounded-[3px] border border-border bg-surface" />
                          Review onboarding diagram on canvas →
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Canvas Pane */}
              {(mode === "split" || mode === "canvas") && (
                <div
                  className={`relative min-h-[300px] overflow-hidden bg-[#fafaf8] dot-grid p-6 ${
                    mode === "split" ? "md:col-span-5" : "md:col-span-10"
                  }`}
                >
                  <svg
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <path
                      d="M 168 102 C 212 102, 200 185, 240 185"
                      stroke="#a3a098"
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                      fill="none"
                    />
                    <path
                      d="M 142 260 C 190 260, 210 212, 240 212"
                      stroke="#2f55ff"
                      strokeWidth="1.25"
                      fill="none"
                    />
                  </svg>

                  <div className="relative h-full min-h-[290px]">
                    <div className="absolute left-2 top-6 w-40 rounded-lg border border-border bg-surface p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-muted">
                        Client
                      </p>
                      <p className="mt-1 text-xs font-medium text-foreground">
                        Tiptap A4 Editor
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        IndexedDB offline cache
                      </p>
                    </div>

                    <div className="absolute left-4 top-48 w-36 rounded-lg border border-[#e7deb8] bg-[#fdfaf0] p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-[#8c7322]">
                        Note
                      </p>
                      <p className="mt-1 text-[11.5px] leading-snug text-[#3d3415]">
                        Keep export faithful for PDF and Word.
                      </p>
                    </div>

                    <div className="absolute right-2 top-32 w-40 rounded-lg border border-foreground/20 bg-surface p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-accent">
                        Storage
                      </p>
                      <p className="mt-1 text-xs font-medium text-foreground">
                        MongoDB + Clerk
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Role-scoped API routes
                      </p>
                    </div>

                    <div className="pointer-events-none absolute left-[46%] top-[24%] animate-cursor-a">
                      <CursorIcon color="#2f55ff" className="h-3.5 w-3.5" />
                      <span className="ml-3 -mt-1 inline-block rounded bg-accent px-1.5 py-0.5 text-[9px] font-medium text-white">
                        Maya
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
