"use client";

import { useState } from "react";
import { CANVAS_TEMPLATES, DOC_TEMPLATES } from "../lib/templates";
import { IconClose, IconSearch } from "./Icons";

const DOC_DESCRIPTIONS = {
  prd: "Problem, checklist metrics, and milestones table.",
  "meeting-notes": "Agenda, decisions, and assignable action items.",
  resume: "Clean single-column experience and skills layout.",
  rfc: "Context, proposed architecture, and trade-offs.",
  proposal: "Executive summary, scope, and timeline table.",
};

const CANVAS_DESCRIPTIONS = {
  flowchart: "Decision diamond with branching arrows.",
  kanban: "Three-column To Do / In Progress / Done board.",
  mindmap: "Central idea radiating curved branches.",
  retro: "Went well, needs work, and action items.",
  wireframe: "Landing page hero and feature card grid.",
};

function DocMiniPreview({ id }) {
  return (
    <div className="flex h-24 items-end justify-center overflow-hidden border-b border-border bg-[#f4f3ef] px-4 pt-3">
      <div className="h-full w-32 rounded-t border border-b-0 border-border bg-white p-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="h-2 w-3/4 rounded-sm bg-foreground/75" />
        <div className="mt-1.5 h-1 w-full rounded-sm bg-foreground/15" />
        {id === "prd" && (
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-[2px] bg-accent/70" />
              <span className="h-1 flex-1 rounded-sm bg-foreground/15" />
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-0.5">
              <span className="h-2.5 rounded-[1px] bg-surface-muted" />
              <span className="h-2.5 rounded-[1px] bg-surface-muted" />
              <span className="h-2.5 rounded-[1px] bg-surface-muted" />
            </div>
          </div>
        )}
        {id === "meeting-notes" && (
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-foreground/40" />
              <span className="h-1 w-4/5 rounded-sm bg-foreground/15" />
            </div>
            <div className="flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-foreground/40" />
              <span className="h-1 w-3/5 rounded-sm bg-foreground/15" />
            </div>
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-[2px] border border-foreground/30" />
              <span className="h-1 w-2/3 rounded-sm bg-foreground/15" />
            </div>
          </div>
        )}
        {id === "resume" && (
          <div className="mt-2 space-y-1.5">
            <div className="h-1 w-1/2 rounded-sm bg-accent/60" />
            <div className="h-1 w-full rounded-sm bg-foreground/15" />
            <div className="h-1 w-5/6 rounded-sm bg-foreground/15" />
            <div className="h-1 w-2/3 rounded-sm bg-foreground/15" />
          </div>
        )}
        {id === "rfc" && (
          <div className="mt-2 space-y-1.5">
            <div className="border-l-2 border-accent pl-1.5">
              <div className="h-1 w-4/5 rounded-sm bg-foreground/25" />
              <div className="mt-1 h-1 w-3/5 rounded-sm bg-foreground/15" />
            </div>
            <div className="h-1 w-full rounded-sm bg-foreground/12" />
          </div>
        )}
        {id === "proposal" && (
          <div className="mt-2 grid grid-cols-2 gap-1">
            <span className="h-4 rounded-[2px] bg-surface-muted" />
            <span className="h-4 rounded-[2px] bg-surface-muted" />
            <span className="h-4 rounded-[2px] bg-surface-muted" />
            <span className="h-4 rounded-[2px] bg-surface-muted" />
          </div>
        )}
      </div>
    </div>
  );
}

function CanvasMiniPreview({ content }) {
  const objects = content?.objects || [];
  const edges = content?.edges || [];

  return (
    <div className="h-24 overflow-hidden border-b border-border bg-[#fafaf8] dot-grid p-2">
      <svg viewBox="0 0 900 470" className="h-full w-full">
        {edges.map((e) => {
          const a = objects.find((o) => o.id === e.from);
          const b = objects.find((o) => o.id === e.to);
          if (!a || !b) return null;
          return (
            <line
              key={e.id}
              x1={a.x + (a.width || 120) / 2}
              y1={a.y + (a.height || 80) / 2}
              x2={b.x + (b.width || 120) / 2}
              y2={b.y + (b.height || 80) / 2}
              stroke="#64748b"
              strokeWidth="4"
            />
          );
        })}
        {objects.map((o) => {
          if (o.type === "circle") {
            return (
              <ellipse
                key={o.id}
                cx={o.x + o.width / 2}
                cy={o.y + o.height / 2}
                rx={o.width / 2}
                ry={o.height / 2}
                fill={o.fill}
                stroke={o.stroke}
                strokeWidth="4"
              />
            );
          }
          if (o.type === "diamond") {
            const pts = `${o.x + o.width / 2},${o.y} ${o.x + o.width},${o.y + o.height / 2} ${o.x + o.width / 2},${o.y + o.height} ${o.x},${o.y + o.height / 2}`;
            return (
              <polygon
                key={o.id}
                points={pts}
                fill={o.fill}
                stroke={o.stroke}
                strokeWidth="4"
              />
            );
          }
          return (
            <rect
              key={o.id}
              x={o.x}
              y={o.y}
              width={o.width}
              height={o.height}
              rx={o.type === "frame" ? 16 : 12}
              fill={o.fill}
              stroke={o.stroke}
              strokeWidth={o.type === "frame" ? 4 : 3}
            />
          );
        })}
      </svg>
    </div>
  );
}

export default function TemplatesGalleryModal({
  open,
  onClose,
  showDocs = true,
  showCanvases = true,
  onSelectTemplate,
}) {
  const [tab, setTab] = useState("all"); // all | document | canvas
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  if (!open) return null;

  const categories = [
    "All",
    ...Array.from(
      new Set([...DOC_TEMPLATES, ...CANVAS_TEMPLATES].map((t) => t.category))
    ).sort(),
  ];

  const q = query.trim().toLowerCase();
  const match = (t) =>
    (category === "All" || t.category === category) &&
    (!q ||
      t.name.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      String(t.description || "").toLowerCase().includes(q));

  const docs = DOC_TEMPLATES.filter(match);
  const canvases = CANVAS_TEMPLATES.filter(match);

  const visibleDocs = showDocs && (tab === "all" || tab === "document");
  const visibleCanvases = showCanvases && (tab === "all" || tab === "canvas");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-surface canvas-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
              Templates gallery
            </h2>
            <p className="text-xs text-muted">
              Start with a structured document or ready-to-edit canvas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
            aria-label="Close templates gallery"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#f8f7f4] px-6 py-3">
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs">
            {[
              { id: "all", label: "All" },
              ...(showDocs ? [{ id: "document", label: "Documents" }] : []),
              ...(showCanvases ? [{ id: "canvas", label: "Canvases" }] : []),
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  tab === item.id
                    ? "bg-foreground text-white"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search templates…"
              className="w-full rounded-lg border border-border bg-surface py-1.5 pl-8 pr-3 text-xs outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap gap-1.5 border-b border-border bg-surface px-6 py-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                category === cat
                  ? "bg-accent text-white"
                  : "bg-surface-muted/80 text-muted hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="flex-1 space-y-7 overflow-y-auto p-6">
          {visibleDocs && docs.length > 0 && (
            <section>
              <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Documents · {docs.length}
              </p>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {docs.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate("document", tpl.title, tpl.html)}
                    className="group overflow-hidden rounded-xl border border-border bg-surface text-left transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-md"
                  >
                    <DocMiniPreview id={tpl.id} />
                    <div className="p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9.5px] uppercase tracking-wider text-muted">
                          {tpl.category}
                        </span>
                        <span className="text-[10px] font-medium text-accent opacity-0 transition group-hover:opacity-100">
                          Use →
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-foreground">
                        {tpl.name}
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
                        {tpl.description || DOC_DESCRIPTIONS[tpl.id] || "Structured document template."}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {visibleCanvases && canvases.length > 0 && (
            <section>
              <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Canvases · {canvases.length}
              </p>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {canvases.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate("canvas", tpl.name, tpl.content)}
                    className="group overflow-hidden rounded-xl border border-border bg-surface text-left transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-md"
                  >
                    <CanvasMiniPreview content={tpl.content} />
                    <div className="p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9.5px] uppercase tracking-wider text-muted">
                          {tpl.category}
                        </span>
                        <span className="text-[10px] font-medium text-accent opacity-0 transition group-hover:opacity-100">
                          Use →
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-foreground">
                        {tpl.name}
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
                        {tpl.description || CANVAS_DESCRIPTIONS[tpl.id] || "Ready-to-edit visual canvas template."}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
