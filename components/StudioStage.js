import { useEffect, useRef, useState } from "react";
import { ArtworkItem, boxStyle, pageStyle } from "./StudioArtwork";
import { bounds, moveItems, resizeItem, expandGroups, scaleSelection } from "../lib/studioGeometry";
import { Glyph } from "./StudioControls";

const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

export default function StudioStage({
  page,
  width,
  height,
  zoom,
  ids,
  select,
  replace,
  edit,
  editing,
  patch,
  grid,
  snap,
  onDropImage,
}) {
  const drag = useRef(null);
  const stage = useRef(null);
  const [preview, setPreview] = useState(null);
  const { elements } = page;
  const shown = preview?.items
    ? elements.map((el) => preview.items.find((item) => item.id === el.id) || el)
    : elements;
  const selected = shown.filter((el) => ids.includes(el.id) && el.visible !== false);
  const single = selected.length === 1 ? selected[0] : null;
  const unit = 1 / zoom;
  const guides = preview?.guides;
  useEffect(() => {
    function cancel(e) {
      if (e.key === "Escape") {
        drag.current = null;
        setPreview(null);
      }
    }
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, []);
  function begin(e, kind, el) {
    if (e.button !== 0 || drag.current) return;
    e.stopPropagation();
    if (editing === el?.id) return;
    let next = ids;
    if (kind === "marquee") {
      next = e.shiftKey ? ids : [];
    } else if (kind === "move") {
      const unitIds = expandGroups(elements, [el.id]);
      if (e.shiftKey) {
        select(
          ids.includes(el.id)
            ? ids.filter((id) => !unitIds.includes(id))
            : [...new Set([...ids, ...unitIds])],
        );
        return;
      }
      if (!ids.includes(el.id)) next = unitIds;
    }
    select(next);
    const items = elements.filter((item) => next.includes(item.id) && item.visible !== false);
    if (items.some((el) => el.locked) && kind !== "marquee") return;
    const rect = stage.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom,
      y = (e.clientY - rect.top) / zoom;
    drag.current = { kind, items, original: next, x, y, pointer: e.pointerId, rect };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const x = (e.clientX - d.rect.left) / zoom,
      y = (e.clientY - d.rect.top) / zoom;
    const dx = x - d.x,
      dy = y - d.y;
    if (!d.result && Math.hypot(dx, dy) * zoom < 3) return;
    const el = d.items[0];
    if (d.kind === "marquee") {
      d.result = {
        marquee: { left: Math.min(d.x, x), top: Math.min(d.y, y), width: Math.abs(dx), height: Math.abs(dy) },
      };
    } else if (d.kind === "move") {
      d.result = moveItems(
        d.items,
        elements.filter((item) => !d.original.includes(item.id)),
        width,
        height,
        dx,
        dy,
        snap && !e.altKey ? 5 / zoom : 0,
      );
    } else if (d.items.length > 1) {
      d.result = { items: scaleSelection(d.items, d.kind, dx, dy) };
    } else if (d.kind === "rotate") {
      const angle = (u, v) => (Math.atan2(v - el.y - el.height / 2, u - el.x - el.width / 2) * 180) / Math.PI;
      const step = e.shiftKey ? 15 : 1;
      const rotation = Math.round(((el.rotation || 0) + angle(x, y) - angle(d.x, d.y)) / step) * step;
      d.result = { items: [{ ...el, rotation: (((rotation % 360) + 540) % 360) - 180 }] };
    } else {
      d.result = {
        items: [resizeItem(el, d.kind, dx, dy, e.shiftKey || el.type !== "shape" || el.shape === "circle")],
      };
    }
    setPreview(d.result);
  }
  function end(e) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    setPreview(null);
    if (e.type !== "pointerup" || !d.result) return;
    if (d.result.items) {
      replace(d.result.items);
      return;
    }
    const r = d.result.marquee;
    const hits = elements.filter((el) => {
      const box = bounds([el]);
      return (
        !el.locked &&
        el.visible !== false &&
        box.x >= r.left &&
        box.y >= r.top &&
        box.x + box.width <= r.left + r.width &&
        box.y + box.height <= r.top + r.height
      );
    });
    select(expandGroups(elements, [...d.original, ...hits.map((el) => el.id)]));
  }
  const handleSize = 11 * unit;
  return (
    <div
      className="ds-stage-wrap"
      style={{ width: width * zoom, height: height * zoom }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDropImage(e.dataTransfer.files[0]);
      }}
    >
      <div
        ref={stage}
        style={{
          position: "absolute",
          width,
          height,
          transform: "scale(" + zoom + ")",
          transformOrigin: "top left",
          touchAction: "none",
          userSelect: "none",
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <div style={pageStyle(page, width, height)} onPointerDown={(e) => begin(e, "marquee")}>
          {shown
            .filter((el) => el.visible !== false)
            .map((el) => (
              <div
                key={el.id}
                className="ds-object"
                data-layer={el.name}
                style={{
                  ...boxStyle(el),
                  opacity: el.opacity ?? 1,
                  cursor: el.locked ? "default" : "move",
                  "--line": unit + "px",
                }}
                onPointerDown={(e) => begin(e, "move", el)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (el.type === "text" && !el.locked) {
                    select([el.id]);
                    edit(el.id);
                  }
                }}
              >
                <ArtworkItem
                  el={el}
                  editing={editing === el.id}
                  onText={(text) => patch({ text }, "typing")}
                  finish={() => edit(null)}
                />
              </div>
            ))}
          {grid && (
            <div className="ds-grid" style={{ backgroundSize: width / 12 + "px " + height / 12 + "px" }} />
          )}
          {guides?.x != null && <div className="ds-guide" style={{ left: guides.x, width: unit, height }} />}
          {guides?.y != null && <div className="ds-guide" style={{ top: guides.y, height: unit, width }} />}
          {preview?.marquee && <div className="ds-marquee" style={preview.marquee} />}
        </div>
        {selected.length > 1 && !selected.some((item) => item.locked) && (
          <div
            className="ds-selection"
            style={{ ...boxStyle(bounds(selected)), outline: unit + "px dashed #6946dc" }}
          >
            {["nw", "ne", "sw", "se"].map((h) => (
              <div
                key={h}
                className="ds-handle"
                title="Scale selection"
                style={{
                  width: handleSize,
                  height: handleSize,
                  borderWidth: 1.4 * unit,
                  left: h.includes("w") ? 0 : "100%",
                  top: h.includes("n") ? 0 : "100%",
                  cursor: h + "-resize",
                }}
                onPointerDown={(e) => begin(e, h)}
              />
            ))}
          </div>
        )}
        {selected.map((el) => (
          <div
            key={el.id}
            className="ds-selection"
            style={{
              ...boxStyle(el),
              outline: 1.8 * unit + "px " + (el.locked ? "dashed #9295a2" : "solid #6842ed"),
            }}
          >
            {single && !el.locked && !editing && (
              <>
                {handles.map((h) => (
                  <div
                    key={h}
                    className="ds-handle"
                    title="Resize"
                    style={{
                      width: handleSize,
                      height: handleSize,
                      borderWidth: 1.4 * unit,
                      left: h.includes("w") ? 0 : h.includes("e") ? "100%" : "50%",
                      top: h.includes("n") ? 0 : h.includes("s") ? "100%" : "50%",
                      cursor: h + "-resize",
                      display:
                        h.length === 1 && (el.width * zoom < 35 || el.height * zoom < 35) ? "none" : "block",
                    }}
                    onPointerDown={(e) => begin(e, h, el)}
                  />
                ))}
                <div
                  title="Rotate · Shift for 15° steps"
                  className="ds-handle ds-rotate"
                  style={{
                    left: "50%",
                    top: el.height + 26 * unit,
                    width: 24 * unit,
                    height: 24 * unit,
                    borderWidth: unit,
                  }}
                  onPointerDown={(e) => begin(e, "rotate", el)}
                >
                  <Glyph name="rotate" size={15 * unit} />
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
