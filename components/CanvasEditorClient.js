"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  BrandMark,
  IconCanvas,
  IconCheck,
  IconMinus,
  IconPlus,
  IconTrash,
} from "./Icons";

const TONE_MAP = {
  amber: {
    card: "border-amber-200 bg-amber-50 text-amber-950",
    swatch: "bg-amber-300 border-amber-400",
  },
  blue: {
    card: "border-blue-200 bg-blue-50 text-blue-950",
    swatch: "bg-blue-300 border-blue-400",
  },
  emerald: {
    card: "border-emerald-200 bg-emerald-50 text-emerald-950",
    swatch: "bg-emerald-300 border-emerald-400",
  },
  rose: {
    card: "border-rose-200 bg-rose-50 text-rose-950",
    swatch: "bg-rose-300 border-rose-400",
  },
  white: {
    card: "border-border bg-surface text-foreground",
    swatch: "bg-white border-border",
  },
};

const NODE_WIDTH = 220;
const NODE_HEIGHT_EST = 128;

export default function CanvasEditorClient({ fileId }) {
  const boardRef = useRef(null);
  const saveTimerRef = useRef(null);
  const hydratedRef = useRef(false);

  const [title, setTitle] = useState("Untitled Canvas");
  const [notes, setNotes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved");

  // Viewport & tools
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState("select"); // select | connect
  const [activeTone, setActiveTone] = useState("amber");
  const [selectedId, setSelectedId] = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);

  // Dragging refs
  const dragStateRef = useRef(null);

  const persist = useCallback(
    async (nextTitle, nextNotes, nextEdges) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/files/${fileId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: nextTitle.trim() || "Untitled Canvas",
            content: { notes: nextNotes, edges: nextEdges },
          }),
        });
        if (!res.ok) throw new Error("Save failed");
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [fileId]
  );

  const scheduleSave = useCallback(
    (nextTitle, nextNotes, nextEdges) => {
      if (!hydratedRef.current) return;
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        persist(nextTitle, nextNotes, nextEdges);
      }, 650);
    },
    [persist]
  );

  useEffect(() => {
    let active = true;

    fetch(`/api/files/${fileId}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Canvas not found");
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const file = data.file;
        setTitle(file.title || "Untitled Canvas");
        const content = file.content && typeof file.content === "object" ? file.content : {};
        setNotes(Array.isArray(content.notes) ? content.notes : []);
        setEdges(Array.isArray(content.edges) ? content.edges : []);
        hydratedRef.current = true;
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load canvas");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [fileId]);

  const updateBoard = (nextNotes, nextEdges, nextTitle = title) => {
    setNotes(nextNotes);
    setEdges(nextEdges);
    scheduleSave(nextTitle, nextNotes, nextEdges);
  };

  const addNode = (kind = "sticky") => {
    const rect = boardRef.current?.getBoundingClientRect();
    const centerX = rect ? (rect.width / 2 - pan.x) / zoom - NODE_WIDTH / 2 : 160;
    const centerY = rect ? (rect.height / 2 - pan.y) / zoom - 64 : 120;
    const jitter = (notes.length % 5) * 24;

    const newNode = {
      id: `node-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind,
      title: kind === "card" ? "Frame Title" : "Note",
      text: kind === "card" ? "Describe this flow or idea…" : "Write your thought…",
      x: Math.round(centerX + jitter),
      y: Math.round(centerY + jitter),
      tone: kind === "card" ? "white" : activeTone,
    };

    const nextNotes = [...notes, newNode];
    setSelectedId(newNode.id);
    setTool("select");
    updateBoard(nextNotes, edges);
  };

  const handleNodeFieldChange = (id, field, value) => {
    const nextNotes = notes.map((n) => (n.id === id ? { ...n, [field]: value } : n));
    updateBoard(nextNotes, edges);
  };

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    const nextNotes = notes.filter((n) => n.id !== selectedId);
    const nextEdges = edges.filter(
      (e) => e.from !== selectedId && e.to !== selectedId && e.id !== selectedId
    );
    setSelectedId(null);
    updateBoard(nextNotes, nextEdges);
  }, [edges, notes, selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCanvasPointerDown = (e) => {
    if (e.target !== e.currentTarget && !e.target.dataset.canvasBg) return;
    setSelectedId(null);
    setConnectFrom(null);
    dragStateRef.current = {
      type: "pan",
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handleNodePointerDown = (e, node) => {
    if (
      e.target.tagName === "INPUT" ||
      e.target.tagName === "TEXTAREA" ||
      e.target.tagName === "BUTTON"
    ) {
      return;
    }

    e.stopPropagation();

    if (tool === "connect") {
      if (!connectFrom) {
        setConnectFrom(node.id);
        setSelectedId(node.id);
      } else if (connectFrom !== node.id) {
        const exists = edges.some(
          (edge) =>
            (edge.from === connectFrom && edge.to === node.id) ||
            (edge.from === node.id && edge.to === connectFrom)
        );
        if (!exists) {
          const nextEdges = [
            ...edges,
            { id: `edge-${crypto.randomUUID()}`, from: connectFrom, to: node.id },
          ];
          updateBoard(notes, nextEdges);
        }
        setConnectFrom(null);
        setTool("select");
      }
      return;
    }

    setSelectedId(node.id);
    dragStateRef.current = {
      type: "node",
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: node.x,
      originY: node.y,
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragStateRef.current;
    if (!drag) return;

    if (drag.type === "pan") {
      setPan({
        x: drag.originX + (e.clientX - drag.startX),
        y: drag.originY + (e.clientY - drag.startY),
      });
      return;
    }

    if (drag.type === "node") {
      const nextX = Math.round(drag.originX + (e.clientX - drag.startX) / zoom);
      const nextY = Math.round(drag.originY + (e.clientY - drag.startY) / zoom);
      setNotes((prev) =>
        prev.map((n) => (n.id === drag.id ? { ...n, x: nextX, y: nextY } : n))
      );
    }
  };

  const handlePointerUp = () => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
    if (drag?.type === "node") {
      scheduleSave(title, notes, edges);
    }
  };

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    scheduleSave(nextTitle, notes, edges);
  };

  const resetView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };

  const exportJson = () => {
    const payload = JSON.stringify({ title, notes, edges }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(title.trim() || "canvas").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error && !loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <IconCanvas className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">{error}</h1>
        <p className="mt-1 text-sm text-muted">
          The canvas may have been deleted or you don&apos;t have access.
        </p>
        <Link
          href="/dashboard/canvases"
          className="mt-6 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-white hover:bg-foreground/90"
        >
          Back to Canvases
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Top Bar */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-md">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link
            href="/dashboard/canvases"
            className="flex shrink-0 items-center rounded-lg p-1 text-foreground transition hover:bg-surface-muted"
            title="Back to Canvases"
          >
            <BrandMark className="h-6 w-6" />
          </Link>
          <span className="hidden text-xs text-muted sm:inline">/</span>
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            aria-label="Canvas title"
            className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm font-semibold text-foreground outline-none transition hover:bg-surface-muted/70 focus:bg-background focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex ${
              saveState === "saving"
                ? "bg-amber-50 text-amber-700"
                : saveState === "error"
                  ? "bg-rose-50 text-rose-700"
                  : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {saveState === "saved" && <IconCheck className="h-3 w-3" />}
            {saveState === "saving"
              ? "Saving…"
              : saveState === "error"
                ? "Save failed"
                : "Saved"}
          </span>

          {/* Zoom Controls */}
          <div className="hidden items-center gap-0.5 rounded-lg border border-border bg-background p-0.5 md:flex">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
              className="rounded p-1 text-muted hover:bg-surface hover:text-foreground"
              aria-label="Zoom out"
            >
              <IconMinus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="w-12 rounded px-1 py-0.5 font-mono text-[11px] font-medium text-foreground hover:bg-surface"
              title="Reset view"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
              className="rounded p-1 text-muted hover:bg-surface hover:text-foreground"
              aria-label="Zoom in"
            >
              <IconPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={exportJson}
            className="hidden rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted sm:inline-flex"
          >
            Export JSON
          </button>

          <Suspense fallback={<div className="h-7 w-7 rounded-full bg-surface-muted" />}>
            <UserButton />
          </Suspense>
        </div>
      </header>

      {/* Infinite Canvas Viewport */}
      <div
        ref={boardRef}
        data-canvas-bg="true"
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative flex-1 touch-none overflow-hidden bg-background dot-grid ${
          tool === "connect" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            Loading canvas…
          </div>
        ) : (
          <div
            data-canvas-bg="true"
            className="absolute inset-0 origin-top-left"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* Dynamic Connector Edges */}
            <svg
              className="pointer-events-none absolute inset-0 h-[4000px] w-[4000px] overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,0 L8,4 L0,8 Z" fill="#2f55ff" />
                </marker>
              </defs>
              {edges.map((edge) => {
                const from = notes.find((n) => n.id === edge.from);
                const to = notes.find((n) => n.id === edge.to);
                if (!from || !to) return null;

                const x1 = from.x + NODE_WIDTH / 2;
                const y1 = from.y + NODE_HEIGHT_EST / 2;
                const x2 = to.x + NODE_WIDTH / 2;
                const y2 = to.y + NODE_HEIGHT_EST / 2;

                return (
                  <line
                    key={edge.id}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#2f55ff"
                    strokeWidth="2"
                    markerEnd="url(#arrowhead)"
                  />
                );
              })}
            </svg>

            {/* Empty hint */}
            {notes.length === 0 && (
              <div
                data-canvas-bg="true"
                className="pointer-events-none absolute left-1/2 top-44 -translate-x-1/2 rounded-2xl border border-dashed border-border bg-surface/90 px-6 py-5 text-center backdrop-blur-xs"
              >
                <p className="text-sm font-medium text-foreground">
                  Your infinite canvas is blank
                </p>
                <p className="mt-1 text-xs text-muted">
                  Use the toolbar below to add sticky notes, frame cards, or connectors.
                </p>
              </div>
            )}

            {/* Nodes */}
            {notes.map((node) => {
              const toneStyle = TONE_MAP[node.tone] || TONE_MAP.amber;
              const isSelected = selectedId === node.id || connectFrom === node.id;

              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  style={{ left: node.x, top: node.y, width: NODE_WIDTH }}
                  className={`absolute select-none rounded-2xl border p-3.5 shadow-sm transition-shadow ${
                    toneStyle.card
                  } ${
                    isSelected
                      ? "ring-2 ring-accent shadow-md"
                      : "hover:shadow-md"
                  } ${tool === "connect" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
                >
                  <input
                    type="text"
                    value={node.title}
                    onChange={(e) =>
                      handleNodeFieldChange(node.id, "title", e.target.value)
                    }
                    aria-label="Card title"
                    className="w-full bg-transparent text-xs font-semibold uppercase tracking-wider opacity-80 outline-none"
                  />
                  <textarea
                    rows={3}
                    value={node.text}
                    onChange={(e) =>
                      handleNodeFieldChange(node.id, "text", e.target.value)
                    }
                    aria-label="Card text"
                    className="mt-1.5 w-full resize-none bg-transparent text-sm leading-snug outline-none"
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Connect Mode Hint */}
        {tool === "connect" && (
          <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-accent/30 bg-accent-soft px-4 py-1.5 text-xs font-medium text-accent shadow-sm">
            {connectFrom
              ? "Now click a second card to connect"
              : "Click the first card to start a connector"}
          </div>
        )}

        {/* Floating Bottom Toolbar */}
        <div className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-surface/95 p-1.5 canvas-shadow backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              setTool("select");
              setConnectFrom(null);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              tool === "select"
                ? "bg-foreground text-white"
                : "text-muted hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            Select
          </button>

          <button
            type="button"
            onClick={() => addNode("sticky")}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Sticky
          </button>

          <button
            type="button"
            onClick={() => addNode("card")}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Card
          </button>

          <button
            type="button"
            onClick={() => {
              setTool((prev) => (prev === "connect" ? "select" : "connect"));
              setConnectFrom(null);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              tool === "connect"
                ? "bg-accent text-white"
                : "text-muted hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            Connect
          </button>

          <span className="mx-1 h-5 w-px bg-border" />

          {/* Color Swatches */}
          <div className="flex items-center gap-1 px-1">
            {["amber", "blue", "emerald", "rose"].map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setActiveTone(tone)}
                aria-label={`Sticky color ${tone}`}
                className={`h-5 w-5 rounded-full border transition ${
                  TONE_MAP[tone].swatch
                } ${activeTone === tone ? "scale-110 ring-2 ring-foreground/40" : "opacity-80 hover:opacity-100"}`}
              />
            ))}
          </div>

          {selectedId && (
            <>
              <span className="mx-1 h-5 w-px bg-border" />
              <button
                type="button"
                onClick={deleteSelected}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100"
                title="Delete selected"
              >
                <IconTrash className="h-3.5 w-3.5" />
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
