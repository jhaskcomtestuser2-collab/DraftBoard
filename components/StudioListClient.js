"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { STUDIO_FORMATS } from "../lib/studioPresets";
import {
  getTemplatesForFormat,
  STUDIO_TEMPLATE_LAYOUTS,
} from "../lib/studioTemplateLibrary";
import { IconClose, IconSearch, IconTrash } from "./Icons";

export default function StudioListClient() {
  const router = useRouter();
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState("");
  const [activeFormat, setActiveFormat] = useState(null);
  const [tplQuery, setTplQuery] = useState("");
  const [tplLayout, setTplLayout] = useState("All");

  useEffect(() => {
    let active = true;
    fetch("/api/studio")
      .then((r) => (r.ok ? r.json() : { designs: [] }))
      .then((d) => active && setDesigns(d.designs || []))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (formatId, templateId = null, customTitle = null) => {
    const key = templateId || formatId;
    setCreating(key);
    try {
      const res = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formatId,
          templateId,
          title: customTitle || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.design?.id) {
        router.push(`/studio/${data.design.id}`);
      }
    } finally {
      setCreating("");
    }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/studio/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDesigns((prev) => prev.filter((d) => d.id !== id));
    }
  };

  const activeTemplates = useMemo(() => {
    if (!activeFormat) return [];
    const list = getTemplatesForFormat(activeFormat.id);
    const q = tplQuery.trim().toLowerCase();
    return list.filter((t) => {
      const matchLayout = tplLayout === "All" || t.layout === tplLayout;
      const matchQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.theme.toLowerCase().includes(q) ||
        t.paletteName.toLowerCase().includes(q) ||
        t.layout.toLowerCase().includes(q);
      return matchLayout && matchQ;
    });
  }, [activeFormat, tplQuery, tplLayout]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Design Studio
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Graphics, Slides &amp; 450 Templates
          </h1>
          <p className="mt-1 text-sm text-muted">
            9 ready-made format sizes with 50 editable design templates on every single card.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleCreate("slide-16-9")}
          disabled={Boolean(creating)}
          className="rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-surface transition hover:opacity-90 disabled:opacity-50"
        >
          {creating === "slide-16-9" ? "Creating…" : "+ New presentation"}
        </button>
      </div>

      {/* Format Presets (Each opens 50 templates!) */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Choose a format size (50 templates each)
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STUDIO_FORMATS.map((fmt) => {
            const aspect = fmt.width / fmt.height;
            const thumbW = aspect >= 1 ? 56 : Math.round(56 * aspect);
            const thumbH = aspect >= 1 ? Math.round(56 / aspect) : 56;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => {
                  setActiveFormat(fmt);
                  setTplQuery("");
                  setTplLayout("All");
                }}
                className="group flex flex-col items-center justify-between rounded-2xl border border-border bg-surface p-4 text-center transition hover:border-accent/50 hover:shadow-sm"
              >
                <div className="flex h-16 w-full items-center justify-center">
                  <div
                    className="rounded-md border border-border bg-surface-muted/80 transition group-hover:border-accent/50 group-hover:bg-accent-soft/50"
                    style={{ width: thumbW, height: Math.max(18, thumbH) }}
                  />
                </div>
                <p className="mt-2 text-xs font-semibold text-foreground group-hover:text-accent">
                  {fmt.label}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-muted">
                  {fmt.width}×{fmt.height} ({fmt.ratio})
                </p>
                <span className="mt-2 rounded-full bg-accent-soft/60 px-2 py-0.5 text-[10px] font-semibold text-accent">
                  50 templates
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Designs */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Your designs ({designs.length})
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : designs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No designs yet
            </p>
            <p className="mt-1 text-xs text-muted">
              Click any format card above to browse its 50 templates and start designing.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {designs.map((d) => (
              <Link
                key={d.id}
                href={`/studio/${d.id}`}
                className="group overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-foreground/25 hover:shadow-sm"
              >
                <div
                  className="flex h-28 items-center justify-center border-b border-border/70 p-3"
                  style={{ background: d.previewBg }}
                >
                  <span className="rounded-md border border-border bg-surface/90 px-2 py-0.5 font-mono text-[10px] text-foreground shadow-xs">
                    {d.width}×{d.height}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2 p-3.5">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-accent">
                      {d.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {d.pageCount} {d.pageCount === 1 ? "page" : "pages"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(d.id, e)}
                    title="Delete design"
                    className="rounded-lg p-1.5 text-muted opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 50-Template Gallery Modal for Selected Format */}
      {activeFormat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none bg-foreground/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveFormat(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="border-b border-border bg-surface px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-foreground">
                    {activeFormat.label} Templates
                  </h2>
                  <p className="text-xs text-muted">
                    {activeTemplates.length} of 50 designs · {activeFormat.width}×{activeFormat.height} ({activeFormat.ratio})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCreate(activeFormat.id)}
                    disabled={Boolean(creating)}
                    className="rounded-xl bg-foreground px-3.5 py-2 text-xs font-medium text-surface hover:opacity-90 disabled:opacity-50"
                  >
                    + Start blank
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFormat(null)}
                    aria-label="Close templates gallery"
                    className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {STUDIO_TEMPLATE_LAYOUTS.map((layout) => (
                    <button
                      key={layout}
                      type="button"
                      onClick={() => setTplLayout(layout)}
                      className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                        tplLayout === layout
                          ? "bg-foreground text-surface"
                          : "bg-surface-muted text-muted hover:text-foreground"
                      }`}
                    >
                      {layout}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-56">
                  <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    value={tplQuery}
                    onChange={(e) => setTplQuery(e.target.value)}
                    placeholder="Search 50 templates…"
                    className="w-full rounded-xl border border-border bg-background py-1.5 pl-8 pr-3 text-xs outline-none focus:border-accent"
                  />
                </div>
              </div>
            </div>

            {/* Template Cards Grid */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {activeTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={Boolean(creating)}
                    onClick={() => handleCreate(activeFormat.id, tpl.id, tpl.title)}
                    className="group overflow-hidden rounded-xl border border-border bg-background text-left transition hover:border-accent/50 hover:shadow-md disabled:opacity-60"
                  >
                    <div
                      className="flex h-28 flex-col justify-between p-3"
                      style={{ background: tpl.previewBg }}
                    >
                      <span
                        className="w-fit rounded px-1.5 py-0.5 font-mono text-[9px] font-bold"
                        style={{
                          backgroundColor: tpl.previewAccent,
                          color: tpl.palette.pillText,
                        }}
                      >
                        {tpl.previewTag}
                      </span>
                      <p
                        className="line-clamp-2 text-xs font-extrabold leading-tight tracking-tight"
                        style={{ color: tpl.previewText }}
                      >
                        {tpl.theme}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-surface px-2.5 py-2">
                      <span className="truncate text-[11px] font-medium text-foreground">
                        {tpl.title}
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-accent opacity-0 transition group-hover:opacity-100">
                        Use
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
