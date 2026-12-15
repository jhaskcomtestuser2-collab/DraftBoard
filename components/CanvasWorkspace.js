"use client";

import { useState, useEffect, useRef } from "react";
import "./canvasWorkspace.css";

const paths = {
  select: "M5 3l15 10-7 1-4 7z",
  hand: "M6 12V6a1.5 1.5 0 013 0v5-7a1.5 1.5 0 013 0v7-6a1.5 1.5 0 013 0v6-4a1.5 1.5 0 013 0v8a6 6 0 01-6 6h-1q-3 0-5-3l-4-6q0-3 4 0z",
  sticky: "M4 4h16v11l-5 5H4zM15 20v-5h5",
  text: "M5 7V4h14v3M12 4v16M8 20h8",
  rect: "M4 4h16v16H4z",
  circle: "M21 12a9 9 0 11-18 0 9 9 0 0118 0",
  triangle: "M12 3l10 17H2z",
  diamond: "M12 2l10 10-10 10L2 12z",
  shapes: "M4 4h11v11H4zM21 15a6 6 0 11-12 0 6 6 0 0112 0",
  arrow: "M4 20L20 4M9 4h11v11",
  line: "M4 20L20 4",
  pen: "M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",
  eraser: "M3 14L14 3l7 7-10 10H9zM8 9l7 7M11 20h10",
  frame: "M7 2v20M17 2v20M2 7h20M2 17h20",
  laser: "M3 21l10-10M16 2v4m2 2h4m-6 3v4M9 8h3m7-3 2-2",
  image:
    "M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M17 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0",
  embed: "M9 15l6-6M7 11l-2 2a4 4 0 006 6l2-2M17 13l2-2a4 4 0 00-6-6l-2 2",
  more: "M5 12h.5M12 12h.5M19 12h.5",
  add: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  redo: "M15 5l6 6-6 6M21 11H10q-7 0-7 8",
  fit: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  templates: "M3 4h18v16H3zM11 4v16M11 12h10",
  comments: "M4 4h16v13h-9l-6 4v-4H4zM8 9h8M8 13h5",
  close: "M6 6l12 12M6 18L18 6",
};
export function Glyph({ name }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Menu({ name, label, active, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (!ref.current.contains(e.target)) setOpen(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        ref.current.querySelector("button").focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={ref} className="cw-menu">
      <button
        title={label}
        aria-label={label}
        aria-expanded={open}
        aria-pressed={active}
        onClick={() => setOpen(!open)}
      >
        <Glyph name={name} />
      </button>
      {open && (
        <div
          className="cw-panel"
          onClick={(e) => {
            if (e.target.closest("button")) setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
export function ToolDock({
  tools,
  tool,
  choose,
  upload,
  embed,
  elements,
  toggleElements,
}) {
  const item = (id, expanded = false) => {
    const t = tools.find((t) => t.id === id);
    return (
      <button
        key={id}
        title={t.label + " (" + t.hint + ")"}
        aria-label={t.label}
        aria-pressed={tool === id}
        onClick={() => choose(id)}
      >
        <Glyph name={id} />
        {expanded && (
          <>
            {t.label}
            <kbd>{t.hint}</kbd>
          </>
        )}
      </button>
    );
  };
  const shapes = ["rect", "circle", "diamond", "triangle"];
  const extra = ["line", "eraser", "frame", "laser"];
  return (
    <div className="cw-bar cw-dock" role="group" aria-label="Drawing tools">
      {item("select")}
      {item("hand")}
      <i />
      {item("sticky")}
      {item("text")}
      <Menu
        name={shapes.includes(tool) ? tool : "shapes"}
        label="Shapes"
        active={shapes.includes(tool)}
      >
        {shapes.map((id) => item(id, true))}
      </Menu>
      {item("arrow")}
      {item("pen")}
      <Menu
        name={extra.includes(tool) ? tool : "more"}
        label="More tools"
        active={extra.includes(tool)}
      >
        {extra.map((id) => item(id, true))}
        <hr />
        <button onClick={upload}>
          <Glyph name="image" />
          Upload image
        </button>
        <button onClick={embed}>
          <Glyph name="embed" />
          Embed link
        </button>
      </Menu>
      <i />
      <button
        className="cw-elements"
        title="Elements"
        aria-label="Elements"
        aria-pressed={elements}
        onClick={toggleElements}
      >
        <Glyph name="add" />
        <span>Elements</span>
      </button>
    </div>
  );
}

export function TemplateTile({ tpl, apply, getBounds }) {
  const { objects, edges } = tpl.content;
  const b = getBounds(objects);
  const nodes = new Map(objects.map((o) => [o.id, o]));
  return (
    <button className="cw-tile" onClick={() => apply(tpl)}>
      <svg
        aria-hidden="true"
        viewBox={[
          b.minX - 16,
          b.minY - 16,
          b.maxX - b.minX + 32,
          b.maxY - b.minY + 32,
        ].join(" ")}
      >
        {edges.map((e) => {
          const a = nodes.get(e.from),
            c = nodes.get(e.to);
          return (
            a &&
            c && (
              <line
                key={e.id}
                x1={a.x + a.width / 2}
                y1={a.y + a.height / 2}
                x2={c.x + c.width / 2}
                y2={c.y + c.height / 2}
                stroke="#77839d"
                strokeWidth="6"
              />
            )
          );
        })}
        {objects.map((o) => (
          <rect
            key={o.id}
            x={o.x}
            y={o.y}
            width={o.width}
            height={o.height}
            rx={o.type === "circle" ? "50%" : 12}
            fill={o.fill}
            stroke={o.stroke}
            strokeWidth="4"
            transform={
              o.type === "diamond"
                ? "rotate(45 " +
                  (o.x + o.width / 2) +
                  " " +
                  (o.y + o.height / 2) +
                  ")"
                : undefined
            }
          />
        ))}
      </svg>
      {tpl.name}
    </button>
  );
}
