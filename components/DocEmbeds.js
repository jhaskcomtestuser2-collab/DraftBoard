"use client";

import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCanvas } from "./Icons";

export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-page-break": "true",
        class: "doc-page-break",
      }),
      "Page Break",
    ];
  },

  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    };
  },
});

function CanvasEmbedView({ node, deleteNode, selected }) {
  const { canvasId, canvasTitle } = node.attrs;
  const [objects, setObjects] = useState([]);

  useEffect(() => {
    if (!canvasId) return;
    let active = true;
    fetch(`/api/files/${canvasId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.file?.content) return;
        const c = data.file.content;
        setObjects(Array.isArray(c.objects) ? c.objects : Array.isArray(c.notes) ? c.notes : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canvasId]);

  return (
    <NodeViewWrapper
      className={`my-4 overflow-hidden rounded-xl border bg-surface ${
        selected ? "border-accent ring-2 ring-accent/25" : "border-border"
      }`}
      contentEditable={false}
    >
      <div className="flex items-center justify-between border-b border-border bg-[#f8f7f4] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 font-medium text-foreground">
          <IconCanvas className="h-3.5 w-3.5 text-accent" />
          <span>{canvasTitle || "Embedded Canvas"}</span>
          <span className="font-mono text-[10px] text-muted">
            {objects.length} items
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/canvas/${canvasId}`}
            className="rounded border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-surface-muted"
          >
            Open board →
          </Link>
          <button
            type="button"
            onClick={deleteNode}
            className="rounded px-1.5 py-0.5 text-[11px] text-rose-600 hover:bg-rose-50"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="relative h-44 overflow-hidden bg-[#fafaf8] dot-grid p-3">
        {objects.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted">
            Live canvas preview
          </div>
        ) : (
          <svg viewBox="0 0 900 480" className="h-full w-full">
            {objects.slice(0, 20).map((o, i) => {
              if (o.type === "path") return null;
              const x = typeof o.x === "number" ? o.x : 40 + (i % 4) * 190;
              const y = typeof o.y === "number" ? o.y : 40 + Math.floor(i / 4) * 120;
              const w = o.width || 160;
              const h = o.height || 80;
              return (
                <g key={o.id || i}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx="10"
                    fill={o.fill === "transparent" ? "#f3f1ec" : o.fill || "#fef3c7"}
                    stroke={o.stroke === "transparent" ? "#cbd5e1" : o.stroke || "#94a3b8"}
                    strokeWidth="2"
                  />
                  {o.text && (
                    <text
                      x={x + w / 2}
                      y={y + h / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="16"
                      fill="#141413"
                    >
                      {String(o.text).slice(0, 22)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const CanvasEmbed = Node.create({
  name: "canvasEmbed",
  group: "block",
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      canvasId: { default: "" },
      canvasTitle: { default: "Embedded Canvas" },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-canvas-embed="true"]',
        getAttrs: (el) => ({
          canvasId: el.getAttribute("data-canvas-id") || "",
          canvasTitle: el.getAttribute("data-canvas-title") || "Embedded Canvas",
        }),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-canvas-embed": "true",
        "data-canvas-id": HTMLAttributes.canvasId,
        "data-canvas-title": HTMLAttributes.canvasTitle,
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CanvasEmbedView);
  },

  addCommands() {
    return {
      insertCanvasEmbed:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs }),
    };
  },
});
