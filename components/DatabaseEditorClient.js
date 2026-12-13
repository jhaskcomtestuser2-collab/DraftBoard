"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COLUMN_TYPES } from "../lib/databasePresets";
import { BrandMark, IconClose, IconSearch, IconTrash } from "./Icons";

const VIEWS = [
  { id: "table", label: "Table" },
  { id: "board", label: "Board" },
  { id: "calendar", label: "Calendar" },
  { id: "gallery", label: "Gallery" },
];

const BADGE_PALETTE = [
  "bg-blue-500/10 text-blue-700 border-blue-500/20",
  "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  "bg-amber-500/10 text-amber-700 border-amber-500/20",
  "bg-violet-500/10 text-violet-700 border-violet-500/20",
  "bg-rose-500/10 text-rose-700 border-rose-500/20",
  "bg-cyan-500/10 text-cyan-700 border-cyan-500/20",
];

function badgeStyle(value = "") {
  let hash = 0;
  const s = String(value);
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return BADGE_PALETTE[hash % BADGE_PALETTE.length];
}

function makeId(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"' && inQuotes) {
      cur += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result.map((s) => s.trim());
}

export default function DatabaseEditorClient({ databaseId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved");
  const [title, setTitle] = useState("Untitled Database");
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [view, setView] = useState("table");

  // Filter, sort, group
  const [search, setSearch] = useState("");
  const [filterColId, setFilterColId] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [sortColId, setSortColId] = useState("");
  const [sortDir, setSortDir] = useState("asc");
  const [groupColId, setGroupColId] = useState("");

  // Column editor modal
  const [colModalOpen, setColModalOpen] = useState(false);
  const [editingCol, setEditingCol] = useState(null);
  const [colName, setColName] = useState("");
  const [colType, setColType] = useState("text");
  const [colOptions, setColOptions] = useState("");

  // Calendar month navigation
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const saveTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/databases/${databaseId}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "Database not found");
        return data.database;
      })
      .then((db) => {
        if (!active) return;
        setTitle(db.title || "Untitled Database");
        setColumns(db.columns || []);
        setRows(db.rows || []);
        setError("");
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [databaseId]);

  const scheduleSave = useCallback(
    (nextTitle, nextCols, nextRows) => {
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`/api/databases/${databaseId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: nextTitle,
              columns: nextCols,
              rows: nextRows,
            }),
          });
          setSaveState(res.ok ? "saved" : "error");
        } catch {
          setSaveState("error");
        }
      }, 450);
    },
    [databaseId]
  );

  const commit = (nextCols, nextRows, nextTitle = title) => {
    setColumns(nextCols);
    setRows(nextRows);
    scheduleSave(nextTitle, nextCols, nextRows);
  };

  const updateCell = (rowId, colId, value) => {
    const nextRows = rows.map((r) =>
      r.id === rowId ? { ...r, cells: { ...(r.cells || {}), [colId]: value } } : r
    );
    commit(columns, nextRows);
  };

  const addRow = (initialCells = {}) => {
    const cells = {};
    columns.forEach((c) => {
      cells[c.id] = c.type === "checkbox" ? false : "";
    });
    const nextRow = { id: makeId("r"), cells: { ...cells, ...initialCells } };
    commit(columns, [...rows, nextRow]);
  };

  const deleteRow = (rowId) => {
    commit(
      columns,
      rows.filter((r) => r.id !== rowId)
    );
  };

  const openAddColumn = () => {
    setEditingCol(null);
    setColName("");
    setColType("text");
    setColOptions("Option 1, Option 2, Option 3");
    setColModalOpen(true);
  };

  const openEditColumn = (col) => {
    setEditingCol(col);
    setColName(col.name);
    setColType(col.type);
    setColOptions((col.options || []).join(", "));
    setColModalOpen(true);
  };

  const saveColumn = (e) => {
    e.preventDefault();
    const cleanName = colName.trim();
    if (!cleanName) return;
    const opts =
      colType === "status" || colType === "select"
        ? colOptions
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    if (editingCol) {
      const nextCols = columns.map((c) =>
        c.id === editingCol.id
          ? { ...c, name: cleanName, type: colType, options: opts }
          : c
      );
      commit(nextCols, rows);
    } else {
      const newCol = { id: makeId("c"), name: cleanName, type: colType, options: opts };
      commit([...columns, newCol], rows);
    }
    setColModalOpen(false);
  };

  const deleteColumn = (colId) => {
    const nextCols = columns.filter((c) => c.id !== colId);
    const nextRows = rows.map((r) => {
      const nextCells = { ...(r.cells || {}) };
      delete nextCells[colId];
      return { ...r, cells: nextCells };
    });
    if (groupColId === colId) setGroupColId("");
    if (sortColId === colId) setSortColId("");
    if (filterColId === colId) {
      setFilterColId("");
      setFilterValue("");
    }
    commit(nextCols, nextRows);
    setColModalOpen(false);
  };

  const exportCsv = () => {
    const escape = (v) => {
      const s = String(v ?? "");
      if (s.includes(",") || s.includes('"') || s.includes("\n")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const header = columns.map((c) => escape(c.name)).join(",");
    const body = rows.map((r) =>
      columns.map((c) => escape(r.cells?.[c.id])).join(",")
    );
    const blob = new Blob([[header, ...body].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9-_]+/gi, "_") || "database"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "").replace(/\r\n/g, "\n");
      const lines = text.split("\n").filter((l) => l.trim().length > 0);
      if (lines.length === 0) return;
      const headers = parseCsvLine(lines[0]);
      const importedCols = headers.map((h) => ({
        id: makeId("c"),
        name: h || "Column",
        type: "text",
        options: [],
      }));
      const importedRows = lines.slice(1).map((line) => {
        const vals = parseCsvLine(line);
        const cells = {};
        importedCols.forEach((col, i) => {
          cells[col.id] = vals[i] ?? "";
        });
        return { id: makeId("r"), cells };
      });
      commit(importedCols, importedRows);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const primaryCol = columns[0];
  const boardCol = columns.find((c) => c.type === "status" || c.type === "select");
  const dateCol = columns.find((c) => c.type === "date");

  const processedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = rows.filter((r) => {
      if (q) {
        const match = Object.values(r.cells || {}).some((v) =>
          String(v ?? "").toLowerCase().includes(q)
        );
        if (!match) return false;
      }
      if (filterColId && filterValue !== "") {
        const val = r.cells?.[filterColId];
        if (String(val ?? "") !== filterValue) return false;
      }
      return true;
    });

    if (sortColId) {
      const col = columns.find((c) => c.id === sortColId);
      list = [...list].sort((a, b) => {
        const av = a.cells?.[sortColId] ?? "";
        const bv = b.cells?.[sortColId] ?? "";
        const cmp =
          col?.type === "number"
            ? Number(av || 0) - Number(bv || 0)
            : String(av).localeCompare(String(bv));
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, filterColId, filterValue, sortColId, sortDir, columns]);

  const filterColObj = columns.find((c) => c.id === filterColId);

  const groupedTable = useMemo(() => {
    if (!groupColId) return [{ label: "", items: processedRows }];
    const map = new Map();
    for (const r of processedRows) {
      const key = String(r.cells?.[groupColId] || "Unassigned");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }, [groupColId, processedRows]);

  // Calendar grid computation
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        d
      ).padStart(2, "0")}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [calMonth]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Loading database…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center">
        <p className="text-sm font-medium text-rose-600">{error}</p>
        <Link
          href="/dashboard/databases"
          className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-medium text-foreground hover:bg-surface-muted"
        >
          ← Back to databases
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-2.5 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/dashboard/databases"
            className="flex shrink-0 items-center gap-2 text-muted hover:text-foreground"
            title="Back to Databases"
          >
            <BrandMark className="h-6 w-6" />
          </Link>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              scheduleSave(next, columns, rows);
            }}
            aria-label="Database title"
            className="min-w-0 max-w-xs rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-foreground outline-none hover:border-border focus:border-accent"
          />
          <span
            className={`hidden rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-block ${
              saveState === "saving"
                ? "bg-amber-50 text-amber-700"
                : saveState === "error"
                  ? "bg-rose-50 text-rose-700"
                  : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {saveState === "saving"
              ? "Saving…"
              : saveState === "error"
                ? "Save failed"
                : "Saved"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={openAddColumn}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            + Column
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            Import CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={importCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => addRow()}
            className="rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-surface hover:opacity-90"
          >
            + New row
          </button>
        </div>
      </header>

      {/* View Switcher + Filter / Sort / Group Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface/60 px-4 py-2">
        <div className="inline-flex rounded-xl border border-border bg-surface-muted/60 p-0.5 text-xs">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className={`rounded-lg px-3 py-1 font-medium transition-all ${
                view === v.id
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rows…"
              className="w-36 rounded-lg border border-border bg-surface py-1 pl-7 pr-2 text-xs outline-none focus:border-accent sm:w-44"
            />
          </div>

          <select
            value={filterColId}
            onChange={(e) => {
              setFilterColId(e.target.value);
              setFilterValue("");
            }}
            aria-label="Filter column"
            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none"
          >
            <option value="">Filter…</option>
            {columns
              .filter(
                (c) =>
                  c.type === "status" ||
                  c.type === "select" ||
                  c.type === "checkbox" ||
                  c.type === "person"
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>

          {filterColObj && (
            <select
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
              aria-label="Filter value"
              className="rounded-lg border border-accent/40 bg-accent-soft/40 px-2 py-1 text-xs outline-none"
            >
              <option value="">All</option>
              {filterColObj.type === "checkbox" ? (
                <>
                  <option value="true">Checked</option>
                  <option value="false">Unchecked</option>
                </>
              ) : (
                (filterColObj.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))
              )}
            </select>
          )}

          <select
            value={sortColId}
            onChange={(e) => setSortColId(e.target.value)}
            aria-label="Sort column"
            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none"
          >
            <option value="">Sort…</option>
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {sortColId && (
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
              className="rounded-lg border border-border bg-surface px-2 py-1 text-xs font-medium hover:bg-surface-muted"
            >
              {sortDir === "asc" ? "↑ Asc" : "↓ Desc"}
            </button>
          )}

          {view === "table" && (
            <select
              value={groupColId}
              onChange={(e) => setGroupColId(e.target.value)}
              aria-label="Group by column"
              className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none"
            >
              <option value="">Group…</option>
              {columns
                .filter(
                  (c) =>
                    c.type === "status" ||
                    c.type === "select" ||
                    c.type === "person"
                )
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    By {c.name}
                  </option>
                ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        {/* ── TABLE VIEW ─────────────────────────────────────── */}
        {view === "table" && (
          <div className="space-y-6">
            {groupedTable.map((group) => (
              <div
                key={group.label || "__all"}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs"
              >
                {group.label && (
                  <div className="flex items-center justify-between border-b border-border bg-surface-muted/40 px-4 py-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle(
                        group.label
                      )}`}
                    >
                      {group.label}
                    </span>
                    <span className="text-[11px] text-muted">
                      {group.items.length} items
                    </span>
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted/30">
                        {columns.map((col) => (
                          <th
                            key={col.id}
                            className="min-w-[140px] border-r border-border/70 px-3 py-2.5 font-semibold text-muted last:border-r-0"
                          >
                            <button
                              type="button"
                              onClick={() => openEditColumn(col)}
                              className="flex w-full items-center justify-between gap-2 text-left hover:text-foreground"
                              title="Click to edit column"
                            >
                              <span className="truncate">{col.name}</span>
                              <span className="rounded bg-surface px-1 py-0.5 font-mono text-[9px] uppercase text-muted">
                                {col.type}
                              </span>
                            </button>
                          </th>
                        ))}
                        <th className="w-10 px-2 py-2.5" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {group.items.map((row) => (
                        <tr key={row.id} className="group hover:bg-surface-muted/20">
                          {columns.map((col) => {
                            const val = row.cells?.[col.id];
                            return (
                              <td
                                key={col.id}
                                className="border-r border-border/50 px-2 py-1.5 last:border-r-0"
                              >
                                {col.type === "checkbox" ? (
                                  <div className="flex justify-center">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(val)}
                                      onChange={(e) =>
                                        updateCell(row.id, col.id, e.target.checked)
                                      }
                                      className="h-4 w-4 accent-accent"
                                    />
                                  </div>
                                ) : col.type === "status" ||
                                  col.type === "select" ? (
                                  <select
                                    value={String(val ?? "")}
                                    onChange={(e) =>
                                      updateCell(row.id, col.id, e.target.value)
                                    }
                                    className={`w-full rounded-lg border px-2 py-1 text-[11px] font-medium outline-none ${
                                      val
                                        ? badgeStyle(val)
                                        : "border-transparent bg-transparent text-muted"
                                    }`}
                                  >
                                    <option value="">—</option>
                                    {(col.options || []).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : col.type === "number" ? (
                                  <input
                                    type="number"
                                    value={val ?? ""}
                                    onChange={(e) =>
                                      updateCell(
                                        row.id,
                                        col.id,
                                        e.target.value === ""
                                          ? ""
                                          : Number(e.target.value)
                                      )
                                    }
                                    className="w-full rounded bg-transparent px-1.5 py-1 text-xs tabular-nums outline-none focus:bg-background"
                                  />
                                ) : col.type === "date" ? (
                                  <input
                                    type="date"
                                    value={String(val ?? "")}
                                    onChange={(e) =>
                                      updateCell(row.id, col.id, e.target.value)
                                    }
                                    className="w-full rounded bg-transparent px-1 py-1 text-xs outline-none focus:bg-background"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    value={String(val ?? "")}
                                    onChange={(e) =>
                                      updateCell(row.id, col.id, e.target.value)
                                    }
                                    placeholder={col.type === "person" ? "@name" : "Empty"}
                                    className="w-full rounded bg-transparent px-1.5 py-1 text-xs outline-none focus:bg-background"
                                  />
                                )}
                              </td>
                            );
                          })}
                          <td className="px-2 py-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => deleteRow(row.id)}
                              title="Delete row"
                              className="rounded p-1 text-muted opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    addRow(
                      group.label && groupColId
                        ? { [groupColId]: group.label === "Unassigned" ? "" : group.label }
                        : {}
                    )
                  }
                  className="w-full border-t border-border/70 px-4 py-2 text-left text-xs font-medium text-muted hover:bg-surface-muted/40 hover:text-foreground"
                >
                  + Add row
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ── BOARD (KANBAN) VIEW ────────────────────────────── */}
        {view === "board" &&
          (!boardCol ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
              Add a <strong>Status</strong> or <strong>Select</strong> column to use Board view.
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {(boardCol.options || []).map((lane, laneIdx, allLanes) => {
                const cards = processedRows.filter(
                  (r) => String(r.cells?.[boardCol.id] || "") === lane
                );
                return (
                  <div
                    key={lane}
                    className="flex w-72 shrink-0 flex-col rounded-2xl border border-border bg-surface-muted/40 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle(
                          lane
                        )}`}
                      >
                        {lane}
                      </span>
                      <span className="text-[11px] font-medium text-muted">
                        {cards.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {cards.map((card) => (
                        <div
                          key={card.id}
                          className="rounded-xl border border-border bg-surface p-3 shadow-xs"
                        >
                          <p className="text-xs font-semibold text-foreground">
                            {primaryCol
                              ? card.cells?.[primaryCol.id] || "Untitled"
                              : "Untitled"}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-muted">
                            {columns
                              .filter(
                                (c) =>
                                  c.id !== primaryCol?.id &&
                                  c.id !== boardCol.id &&
                                  card.cells?.[c.id]
                              )
                              .slice(0, 3)
                              .map((c) => (
                                <span
                                  key={c.id}
                                  className="rounded bg-surface-muted px-1.5 py-0.5"
                                >
                                  {c.name}: {String(card.cells[c.id])}
                                </span>
                              ))}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                disabled={laneIdx === 0}
                                onClick={() =>
                                  updateCell(
                                    card.id,
                                    boardCol.id,
                                    allLanes[laneIdx - 1]
                                  )
                                }
                                className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-surface-muted disabled:opacity-30"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                disabled={laneIdx === allLanes.length - 1}
                                onClick={() =>
                                  updateCell(
                                    card.id,
                                    boardCol.id,
                                    allLanes[laneIdx + 1]
                                  )
                                }
                                className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-surface-muted disabled:opacity-30"
                              >
                                →
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteRow(card.id)}
                              className="text-[10px] text-muted hover:text-rose-600"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => addRow({ [boardCol.id]: lane })}
                      className="mt-2.5 rounded-xl border border-dashed border-border py-1.5 text-xs font-medium text-muted hover:bg-surface hover:text-foreground"
                    >
                      + Add item
                    </button>
                  </div>
                );
              })}
            </div>
          ))}

        {/* ── CALENDAR VIEW ──────────────────────────────────── */}
        {view === "calendar" &&
          (!dateCol ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
              Add a <strong>Date</strong> column to plot items on the Calendar view.
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  {calMonth.toLocaleString("default", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth(
                        (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                      )
                    }
                    className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-surface-muted"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    }}
                    className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-surface-muted"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth(
                        (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                      )
                    }
                    className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-surface-muted"
                  >
                    ›
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div
                    key={day}
                    className="bg-surface-muted/50 px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted"
                  >
                    {day}
                  </div>
                ))}
                {calendarDays.map((cell, idx) => {
                  const dayItems = cell
                    ? processedRows.filter(
                        (r) => String(r.cells?.[dateCol.id] || "").slice(0, 10) === cell.iso
                      )
                    : [];
                  return (
                    <div
                      key={cell ? cell.iso : `empty-${idx}`}
                      className="min-h-[96px] bg-surface p-1.5"
                    >
                      {cell && (
                        <>
                          <div className="mb-1 text-[11px] font-medium text-muted">
                            {cell.day}
                          </div>
                          <div className="space-y-1">
                            {dayItems.map((item) => (
                              <div
                                key={item.id}
                                className={`truncate rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${badgeStyle(
                                  boardCol ? item.cells?.[boardCol.id] : ""
                                )}`}
                              >
                                {primaryCol
                                  ? item.cells?.[primaryCol.id] || "Untitled"
                                  : "Untitled"}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

        {/* ── GALLERY VIEW ───────────────────────────────────── */}
        {view === "gallery" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {processedRows.map((row) => (
              <div
                key={row.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:border-foreground/25"
              >
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {primaryCol
                      ? row.cells?.[primaryCol.id] || "Untitled"
                      : "Untitled"}
                  </h3>
                  <div className="mt-3 space-y-1.5 text-xs">
                    {columns
                      .filter((c) => c.id !== primaryCol?.id)
                      .map((c) => {
                        const v = row.cells?.[c.id];
                        if (v === undefined || v === "") return null;
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-muted">{c.name}</span>
                            {c.type === "status" || c.type === "select" ? (
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badgeStyle(
                                  v
                                )}`}
                              >
                                {String(v)}
                              </span>
                            ) : (
                              <span className="truncate font-medium text-foreground">
                                {c.type === "checkbox"
                                  ? v
                                    ? "Yes"
                                    : "No"
                                  : String(v)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
                <div className="mt-4 flex justify-end border-t border-border/60 pt-2">
                  <button
                    type="button"
                    onClick={() => deleteRow(row.id)}
                    className="text-[11px] text-muted hover:text-rose-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addRow()}
              className="flex min-h-[140px] items-center justify-center rounded-2xl border border-dashed border-border text-xs font-medium text-muted hover:bg-surface hover:text-foreground"
            >
              + New card
            </button>
          </div>
        )}
      </main>

      {/* Column Add/Edit Modal */}
      {colModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none bg-foreground/35 p-4 backdrop-blur-sm"
          onClick={() => setColModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                {editingCol ? "Edit column" : "Add column"}
              </h2>
              <button
                type="button"
                onClick={() => setColModalOpen(false)}
                className="rounded-lg p-1 text-muted hover:bg-surface-muted"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveColumn} className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Column name
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={colName}
                  onChange={(e) => setColName(e.target.value)}
                  placeholder="e.g. Priority, Budget, Owner…"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Field type
                </label>
                <select
                  value={colType}
                  onChange={(e) => setColType(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                >
                  {COLUMN_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.glyph} {t.label}
                    </option>
                  ))}
                </select>
              </div>
              {(colType === "status" || colType === "select") && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-muted">
                    Options (comma separated)
                  </label>
                  <input
                    type="text"
                    value={colOptions}
                    onChange={(e) => setColOptions(e.target.value)}
                    placeholder="Todo, In Progress, Done"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 pt-2">
                {editingCol ? (
                  <button
                    type="button"
                    onClick={() => deleteColumn(editingCol.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-100"
                  >
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setColModalOpen(false)}
                    className="rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-surface-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-surface hover:opacity-90"
                  >
                    {editingCol ? "Save" : "Add"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
