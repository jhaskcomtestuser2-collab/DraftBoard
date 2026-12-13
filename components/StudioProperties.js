import { Color, NumberField, Tool } from "./StudioControls";
import { CLIPS } from "./StudioArtwork";

const fonts = [
  "Arial, sans-serif",
  "Georgia, serif",
  "system-ui, sans-serif",
  "Verdana, sans-serif",
  "Impact, sans-serif",
  "Times New Roman, serif",
  "Trebuchet MS, sans-serif",
  "Courier New, monospace",
  "Segoe UI, sans-serif",
  "Garamond, serif",
];
const filters = [
  ["brightness", "Brightness", 100, 200],
  ["contrast", "Contrast", 100, 200],
  ["saturate", "Saturation", 100, 200],
  ["blur", "Blur", 0, 25],
  ["grayscale", "Grayscale", 0, 100],
];

export function TextTools({ el, patch }) {
  const font = el.fontFamily || "system-ui, sans-serif";
  const bold = (el.fontWeight || 600) >= 600;
  return (
    <>
      <select aria-label="Font" value={font} onChange={(e) => patch({ fontFamily: e.target.value })}>
        {[...new Set([...fonts, font])].map((f) => (
          <option key={f} value={f} style={{ fontFamily: f }}>
            {f.split(",")[0]}
          </option>
        ))}
      </select>
      <NumberField
        label="Size"
        min={1}
        max={1200}
        value={el.fontSize || 32}
        onChange={(fontSize) => patch({ fontSize }, "size")}
      />
      <Color
        label="Text color"
        value={el.color || "#141413"}
        onChange={(color) => patch({ color }, "color")}
      />
      <Tool label="Bold" aria-pressed={bold} onClick={() => patch({ fontWeight: bold ? 400 : 700 })}>
        <b>B</b>
      </Tool>
      <Tool
        label="Italic"
        aria-pressed={el.fontStyle === "italic"}
        onClick={() => patch({ fontStyle: el.fontStyle === "italic" ? "normal" : "italic" })}
      >
        <i>I</i>
      </Tool>
      <Tool
        label="Underline"
        aria-pressed={el.textDecoration === "underline"}
        onClick={() => patch({ textDecoration: el.textDecoration === "underline" ? "none" : "underline" })}
      >
        <u>U</u>
      </Tool>
      {["Left", "Center", "Right"].map((a) => (
        <Tool
          key={a}
          icon={"align" + a}
          label={"Text " + a}
          aria-pressed={(el.textAlign || "center") === a.toLowerCase()}
          onClick={() => patch({ textAlign: a.toLowerCase() })}
        />
      ))}
    </>
  );
}

export default function StudioProperties({ items, patch, align, move }) {
  const el = items[0];
  if (!el) return <p>Select a layer to edit its properties.</p>;
  if (items.some((i) => i.locked)) return <p>Unlock the selection to edit.</p>;
  const one = items.length === 1;
  const field = (key, label, min = -9999, max = 9999, step = 1, def = 0) => (
    <NumberField
      label={label}
      min={min}
      max={max}
      step={step}
      value={el[key] ?? def}
      onChange={(v) => patch({ [key]: v }, key)}
    />
  );
  const range = (key, label, def, max, min = 0) => (
    <label className="ds-range" key={key}>
      {label}
      <span>{el[key] ?? def}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={el[key] ?? def}
        onChange={(e) => patch({ [key]: +e.target.value }, key)}
      />
    </label>
  );
  return (
    <>
      {one && el.type === "text" && (
        <>
          <textarea
            className="ds-input"
            aria-label="Text content"
            rows={3}
            value={el.text ?? ""}
            onChange={(e) => patch({ text: e.target.value }, "typing")}
          />
          <div className="ds-row ds-wrap">
            <TextTools el={el} patch={patch} />
          </div>
          <div className="ds-pair">
            {field("letterSpacing", "Tracking", -24, 100, 0.5)}
            {field("lineHeight", "Line", 0.5, 5, 0.1, 1.2)}
          </div>
          <label className="ds-row">
            Effect
            <select
              className="ds-end"
              value={el.effect || "none"}
              onChange={(e) => patch({ effect: e.target.value })}
            >
              {["none", "shadow", "outline", "neon"].map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>
          <div className="ds-row">
            Highlight
            <Color
              label="Highlight"
              value={el.bgPill || "transparent"}
              onChange={(bgPill) => patch({ bgPill }, "bgPill")}
            />
            <Tool label="Clear highlight" onClick={() => patch({ bgPill: "transparent" })}>
              Clear
            </Tool>
          </div>
        </>
      )}
      {one && el.type === "shape" && (
        <>
          <div className="ds-row">
            Fill <Color label="Shape fill" value={el.fill} onChange={(fill) => patch({ fill }, "fill")} />
            <Tool label="Clear fill" onClick={() => patch({ fill: "transparent" })}>
              Clear
            </Tool>
          </div>
          {!CLIPS[el.shape] && (
            <>
              <div className="ds-row">
                Stroke{" "}
                <Color
                  label="Stroke color"
                  value={el.stroke || "transparent"}
                  onChange={(stroke) => patch({ stroke, strokeWidth: el.strokeWidth || 2 }, "stroke")}
                />
                {field("strokeWidth", "px", 0, 200)}
              </div>
            </>
          )}
        </>
      )}
      {one && el.type === "image" && (
        <>
          <div className="ds-row">
            <Tool
              label="Flip horizontally"
              aria-pressed={!!el.flipH}
              onClick={() => patch({ flipH: !el.flipH })}
            >
              Flip H
            </Tool>
            <Tool
              label="Flip vertically"
              aria-pressed={!!el.flipV}
              onClick={() => patch({ flipV: !el.flipV })}
            >
              Flip V
            </Tool>
            <select
              aria-label="Image fit"
              value={el.fit || "cover"}
              onChange={(e) => patch({ fit: e.target.value })}
            >
              <option value="cover">Crop</option>
              <option value="contain">Fit</option>
            </select>
          </div>
          {range("cropX", "Horizontal position", 50, 100)}
          {range("cropY", "Vertical position", 50, 100)}
          {filters.map((args) => range(...args))}
          <Tool
            label="Reset filters"
            onClick={() => patch(Object.fromEntries(filters.map(([key, , v]) => [key, v])))}
          >
            Reset filters
          </Tool>
        </>
      )}
      {one &&
        (el.shape === "rect" || el.type === "image") &&
        range("borderRadius", "Corners", 0, Math.ceil(Math.max(el.width, el.height) / 2))}
      <h4>Position &amp; size</h4>
      {one && (
        <>
          <div className="ds-pair">
            {field("x", "X")}
            {field("y", "Y")}
            {field("width", "W", 1, 16000)}
            {field("height", "H", 1, 16000)}
          </div>
          {field("rotation", "Rotation °", -360, 360)}
        </>
      )}
      <p>Align to {one ? "page" : "selection"}</p>
      <div className="ds-align">
        {["Left", "Center", "Right", "Top", "Middle", "Bottom"].map((a, i) => (
          <Tool key={a} label={"Align " + a} onClick={() => align(i < 3 ? "x" : "y", (i % 3) / 2)}>
            {a}
          </Tool>
        ))}
      </div>
      {one && (
        <div className="ds-pair">
          <Tool label="Backward" icon="down" onClick={() => move(el, -1)}>
            Back
          </Tool>
          <Tool label="Forward" icon="up" onClick={() => move(el, 1)}>
            Forward
          </Tool>
        </div>
      )}
      <label className="ds-range">
        Opacity<span>{Math.round((el.opacity ?? 1) * 100)}%</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round((el.opacity ?? 1) * 100)}
          onChange={(e) => patch({ opacity: e.target.value / 100 }, "opacity")}
        />
      </label>
      <label className="ds-row">
        Animation
        <select
          className="ds-end"
          value={el.animation || "none"}
          onChange={(e) => patch({ animation: e.target.value })}
        >
          {["none", "fade", "rise", "pop"].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </label>
    </>
  );
}
