"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DATABASE_CATEGORIES, DATABASE_PRESETS } from "../lib/databasePresets";
import { IconLayers, IconSearch, IconTrash } from "./Icons";

export default function DatabasesListClient() {
  const router = useRouter();
  const [databases, setDatabases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState("");
  const [query, setQuery] = useState("");
  const [templateQuery, setTemplateQuery] = useState("");
  const [templateCat, setTemplateCat] = useState("All");

  useEffect(() => {
    let active = true;
    fetch("/api/databases")
      .then((r) => (r.ok ? r.json() : { databases: [] }))
      .then((d) => {
        if (active) setDatabases(d.databases || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (presetId) => {
    setCreating(presetId);
    try {
      const wsId =
        typeof window !== "undefined"
          ? window.localStorage.getItem("draftboard:workspaceId") || null
          : null;
      const res = await fetch("/api/databases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presetId, workspaceId: wsId }),
      });
      const data = await res.json();
      if (res.ok && data.database?.id) {
        router.push(`/databases/${data.database.id}`);
      }
    } finally {
      setCreating("");
    }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/databases/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDatabases((prev) => prev.filter((db) => db.id !== id));
    }
  };

  const filteredTemplates = DATABASE_PRESETS.filter((p) => {
    const matchCat = templateCat === "All" || p.category === templateCat;
    const tq = templateQuery.trim().toLowerCase();
    const matchQuery =
      !tq ||
      p.title.toLowerCase().includes(tq) ||
      p.description.toLowerCase().includes(tq) ||
      (p.category || "").toLowerCase().includes(tq);
    return matchCat && matchQuery;
  });

  const filtered = databases.filter(
    (db) =>
      !query.trim() ||
      db.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      (db.description || "").toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Databases
          </h1>
          <p className="mt-1 text-sm text-muted">
            Notion-style tables with Table, Board, Calendar &amp; Gallery views, filters, grouping, and CSV import/export.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleCreate("blank")}
          disabled={Boolean(creating)}
          className="rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {creating === "blank" ? "Creating…" : "+ New database"}
        </button>
      </div>

      {/* Starter Presets (34 Templates) */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Start from a template ({filteredTemplates.length} of {DATABASE_PRESETS.length})
          </h2>
          <div className="relative w-full sm:w-56">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={templateQuery}
              onChange={(e) => setTemplateQuery(e.target.value)}
              placeholder="Search templates…"
              className="w-full rounded-xl border border-border bg-surface py-1.5 pl-8 pr-3 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {DATABASE_CATEGORIES.map((cat) => {
            const active = templateCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setTemplateCat(cat)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-foreground text-surface shadow-xs"
                    : "border border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid max-h-[420px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
          {filteredTemplates.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleCreate(preset.id)}
              disabled={Boolean(creating)}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 text-left transition-all hover:border-accent/40 hover:shadow-sm disabled:opacity-60"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent-soft/60 text-accent">
                    <IconLayers className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
                    {preset.category || "General"}
                  </span>
                </div>
                <p className="text-sm font-semibold text-foreground group-hover:text-accent">
                  {preset.title}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">
                  {preset.description}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-muted">
                <span>
                  {preset.columns.length} cols · {preset.rows.length} rows
                </span>
                <span className="text-accent opacity-0 transition-opacity group-hover:opacity-100">
                  Use →
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Existing Databases */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Your databases ({filtered.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search databases…"
              className="w-full rounded-xl border border-border bg-surface py-1.5 pl-8 pr-3 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No databases yet
            </p>
            <p className="mt-1 text-xs text-muted">
              Pick a template above or click &ldquo;+ New database&rdquo; to create your first table.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((db) => (
              <Link
                key={db.id}
                href={`/databases/${db.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 transition-all hover:border-foreground/25 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-accent">
                      {db.title}
                    </h3>
                    {db.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted">
                        {db.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(db.id, e)}
                    title="Delete database"
                    className="rounded-lg p-1.5 text-muted opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-4 flex items-center justify-between text-[11px] text-muted">
                  <span>
                    {db.columnCount} cols · {db.rowCount} rows
                  </span>
                  <span>Table · Board · Calendar</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
