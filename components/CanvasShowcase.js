"use client";

import { useRef, useState } from "react";
import { IconMinus, IconPlus } from "./Icons";

const INITIAL_NOTES = [
  {
    id: "n1",
    label: "Research",
    text: "Interviews highlighted the gap between written specs and diagrams.",
    x: 28,
    y: 44,
    style: "border-[#e7deb8] bg-[#fdfaf0] text-[#332c14]",
  },
  {
    id: "n2",
    label: "System",
    text: "Attach connectors to cards so layouts stay coherent when dragged.",
    x: 256,
    y: 124,
    style: "border-border bg-surface text-foreground",
  },
  {
    id: "n3",
    label: "Target",
    text: "One workspace for product, design, and engineering reviews.",
    x: 78,
    y: 222,
    style: "border-accent/25 bg-[#f4f6ff] text-foreground",
  },
];

export default function CanvasShowcase() {
  const boardRef = useRef(null);
  const [notes, setNotes] = useState(INITIAL_NOTES);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(null);

  const handlePointerDown = (e, note) => {
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    setDragging({
      id: note.id,
      offsetX: (e.clientX - rect.left) / zoom - note.x,
      offsetY: (e.clientY - rect.top) / zoom - note.y,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragging || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const maxW = Math.max(120, rect.width / zoom - 200);
    const maxH = Math.max(120, rect.height / zoom - 110);
    const nextX = Math.max(16, Math.min(maxW, (e.clientX - rect.left) / zoom - dragging.offsetX));
    const nextY = Math.max(16, Math.min(maxH, (e.clientY - rect.top) / zoom - dragging.offsetY));

    setNotes((prev) =>
      prev.map((n) => (n.id === dragging.id ? { ...n, x: nextX, y: nextY } : n))
    );
  };

  return (
    <section
      id="canvas-showcase"
      className="scroll-mt-16 border-b border-border bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="flex items-center justify-between border-b border-border px-4 py-2">
                <button
                  type="button"
                  onClick={() => {
                    setNotes(INITIAL_NOTES);
                    setZoom(1);
                  }}
                  className="text-xs font-medium text-muted hover:text-foreground"
                >
                  Reset board
                </button>
                <div className="flex items-center gap-1 rounded-md border border-border bg-background p-0.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                    className="rounded p-1 text-muted hover:bg-surface hover:text-foreground"
                    aria-label="Zoom out"
                  >
                    <IconMinus className="h-3 w-3" />
                  </button>
                  <span className="w-11 text-center font-mono text-[11px] text-foreground">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                    className="rounded p-1 text-muted hover:bg-surface hover:text-foreground"
                    aria-label="Zoom in"
                  >
                    <IconPlus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div
                ref={boardRef}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDragging(null)}
                onPointerLeave={() => setDragging(null)}
                className="relative h-[360px] touch-none select-none overflow-hidden bg-[#fafaf8] dot-grid"
              >
                <div
                  className="relative h-full w-full origin-top-left transition-transform duration-150"
                  style={{ transform: `scale(${zoom})` }}
                >
                  <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                    <line
                      x1={notes[0].x + 170}
                      y1={notes[0].y + 44}
                      x2={notes[1].x + 16}
                      y2={notes[1].y + 44}
                      stroke="#a3a098"
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={notes[2].x + 170}
                      y1={notes[2].y + 42}
                      x2={notes[1].x + 80}
                      y2={notes[1].y + 84}
                      stroke="#2f55ff"
                      strokeWidth="1.25"
                    />
                  </svg>

                  {notes.map((note) => (
                    <div
                      key={note.id}
                      onPointerDown={(e) => handlePointerDown(e, note)}
                      style={{ left: note.x, top: note.y }}
                      className={`absolute w-48 cursor-grab rounded-lg border p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] active:cursor-grabbing ${note.style}`}
                    >
                      <p className="font-mono text-[9px] uppercase tracking-wider opacity-60">
                        {note.label}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed">
                        {note.text}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] text-muted">
                  Drag cards to move
                </p>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-4 lg:pt-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              02 · Infinite canvas
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-foreground">
              Diagram systems without fighting layout.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.65] text-muted">
              Place shapes, sticky notes, freehand strokes, and uploaded images
              on a pan-and-zoom grid. Group objects, adjust layers, and export
              sharp SVG or PNG files.
            </p>
            <dl className="mt-8 space-y-3 border-t border-border pt-6 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Shapes</dt>
                <dd className="font-medium text-foreground">Rect, circle, diamond, triangle</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Tools</dt>
                <dd className="font-medium text-foreground">Pen, eraser, line, arrow</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Exports</dt>
                <dd className="font-medium text-foreground">Vector SVG &amp; 2× PNG</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
