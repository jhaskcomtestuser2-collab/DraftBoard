"use client";

import { memo, useSyncExternalStore } from "react";
import { CursorIcon } from "./Icons";

// Only this layer subscribes to motion. Pointer updates never redraw the editor.
export default memo(function LiveCursors({ store, zoom = 1, pageRef, editorRef }) {
  const points = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  return Object.entries(points).map(([id, point]) => {
    let { x, y } = point;
    const page = pageRef?.current;
    if (page && point.pageWidth > 0) {
      const rect = page.getBoundingClientRect();
      const sx = rect.width / page.offsetWidth || zoom;
      const sy = rect.height / page.offsetHeight || zoom;
      x *= page.offsetWidth / point.pageWidth;
      y *= page.offsetHeight / point.pageHeight;
      const ed = editorRef?.current;
      if (
        ed &&
        !ed.isDestroyed &&
        Number.isInteger(point.pos) &&
        point.pos >= 0 &&
        point.pos <= ed.state.doc.content.size
      ) {
        try {
          const anchor = ed.view.coordsAtPos(point.pos);
          x = (anchor.left - rect.left) / sx + point.dx;
          y = (anchor.top - rect.top) / sy + point.dy;
        } catch {
          /* Use page-relative coordinates while content is changing. */
        }
      }
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return (
      <div
        key={id}
        className="pointer-events-none absolute left-0 top-0 z-50 will-change-transform"
        data-live-cursor={id}
        style={{
          transform: "translate3d(" + x + "px," + y + "px,0) scale(" + 1 / zoom + ") translate(-3px,-2px)",
          transformOrigin: "top left",
          transition: point.local ? "none" : "transform 52ms linear",
        }}
      >
        <CursorIcon color={point.color} className="h-4 w-4 drop-shadow-sm" />
        <span
          className="ml-3 -mt-1 inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium text-white shadow-sm"
          style={{ backgroundColor: point.color }}
        >
          {point.name}
        </span>
      </div>
    );
  });
});

export function documentCursor(page, editor, clientX, clientY) {
  if (!page) return null;
  const rect = page.getBoundingClientRect();
  if (
    !rect.width ||
    !rect.height ||
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  )
    return null;
  const pageWidth = page.offsetWidth,
    pageHeight = page.offsetHeight;
  const sx = rect.width / pageWidth,
    sy = rect.height / pageHeight;
  const point = { x: (clientX - rect.left) / sx, y: (clientY - rect.top) / sy, pageWidth, pageHeight };
  if (editor && !editor.isDestroyed) {
    const hit = editor.view.posAtCoords({ left: clientX, top: clientY });
    if (hit) {
      const anchor = editor.view.coordsAtPos(hit.pos);
      const dx = (clientX - anchor.left) / sx,
        dy = (clientY - anchor.top) / sy;
      if (Math.abs(dx) < 25 && Math.abs(dy) < 45) Object.assign(point, { pos: hit.pos, dx, dy });
    }
  }
  return point;
}
