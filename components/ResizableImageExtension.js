"use client";

import Image from "@tiptap/extension-image";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { useRef, useState } from "react";

function ResizableImageView({ node, updateAttributes, selected, deleteNode }) {
  const imgRef = useRef(null);
  const [resizing, setResizing] = useState(false);
  const [liveWidth, setLiveWidth] = useState(null);

  const width = node.attrs.width || "auto";
  const align = node.attrs.align || "left";

  const alignClass =
    align === "center"
      ? "justify-center"
      : align === "right"
        ? "justify-end"
        : "justify-start";

  const startResize = (e, direction = "right") => {
    e.preventDefault();
    e.stopPropagation();
    const imgEl = imgRef.current;
    if (!imgEl) return;

    const startX = e.clientX;
    const startWidth = imgEl.getBoundingClientRect().width;
    setResizing(true);

    const onMove = (moveEvent) => {
      const delta =
        direction === "left"
          ? startX - moveEvent.clientX
          : moveEvent.clientX - startX;
      const nextWidth = Math.max(80, Math.min(1100, Math.round(startWidth + delta)));
      setLiveWidth(nextWidth);
    };

    const onUp = (upEvent) => {
      const delta =
        direction === "left"
          ? startX - upEvent.clientX
          : upEvent.clientX - startX;
      const finalWidth = Math.max(80, Math.min(1100, Math.round(startWidth + delta)));
      setResizing(false);
      setLiveWidth(null);
      updateAttributes({ width: `${finalWidth}px` });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <NodeViewWrapper className={`my-3 flex w-full ${alignClass}`} data-drag-handle>
      <div className="relative inline-block max-w-full">
        {/* Floating Image Toolbar when selected */}
        {selected && (
          <div
            contentEditable={false}
            className="no-print absolute -top-10 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-xl border border-border bg-surface p-1 text-[11px] shadow-md"
          >
            {["25%", "50%", "75%", "100%"].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => updateAttributes({ width: preset })}
                className="rounded-md px-1.5 py-0.5 hover:bg-surface-muted"
              >
                {preset}
              </button>
            ))}
            <button
              type="button"
              onClick={() => updateAttributes({ width: null })}
              className="rounded-md px-1.5 py-0.5 text-muted hover:bg-surface-muted"
            >
              Reset
            </button>
            <span className="mx-0.5 h-3.5 w-px bg-border" />
            {["left", "center", "right"].map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => updateAttributes({ align: dir })}
                className={`rounded-md px-1.5 py-0.5 capitalize ${
                  align === dir ? "bg-accent text-white" : "hover:bg-surface-muted"
                }`}
              >
                {dir[0]}
              </button>
            ))}
            <span className="mx-0.5 h-3.5 w-px bg-border" />
            <button
              type="button"
              onClick={deleteNode}
              className="rounded-md px-1.5 py-0.5 text-rose-600 hover:bg-rose-50"
            >
              Del
            </button>
          </div>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={node.attrs.src}
          alt={node.attrs.alt || ""}
          draggable={false}
          style={{
            width: liveWidth ? `${liveWidth}px` : width,
            maxWidth: "100%",
            height: "auto",
            display: "block",
          }}
          className={`rounded-md ${
            selected || resizing ? "ring-2 ring-accent ring-offset-2" : ""
          }`}
        />

        {/* Drag-to-resize corner handles */}
        {selected && (
          <>
            <button
              type="button"
              aria-label="Resize image from bottom right"
              onPointerDown={(e) => startResize(e, "right")}
              className="no-print absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border-2 border-accent bg-white shadow-xs"
            />
            <button
              type="button"
              aria-label="Resize image from bottom left"
              onPointerDown={(e) => startResize(e, "left")}
              className="no-print absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-sm border-2 border-accent bg-white shadow-xs"
            />
          </>
        )}

        {/* Live pixel width readout while dragging */}
        {resizing && liveWidth && (
          <div className="no-print absolute bottom-2 right-2 rounded-md bg-foreground/85 px-2 py-0.5 font-mono text-[10px] text-white">
            {liveWidth}px
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("width") || element.style.width || null,
        renderHTML: (attributes) => {
          if (!attributes.width) return {};
          return {
            width: attributes.width,
            style: `width: ${attributes.width}; max-width: 100%; height: auto;`,
          };
        },
      },
      align: {
        default: "left",
        parseHTML: (element) => element.getAttribute("data-align") || "left",
        renderHTML: (attributes) => ({
          "data-align": attributes.align || "left",
          style:
            attributes.align === "center"
              ? "display: block; margin-left: auto; margin-right: auto;"
              : attributes.align === "right"
                ? "display: block; margin-left: auto;"
                : "display: block; margin-right: auto;",
        }),
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});
