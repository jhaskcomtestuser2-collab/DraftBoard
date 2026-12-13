import { useEffect, useRef, useState } from "react";
import { clamp } from "../lib/studioGeometry";

const paths = {
  templates: "M3 3h18v7H3z M3 14h7v7H3z M14 14h7v7h-7z",
  elements: "M3 4h7v7H3z M17.5 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M12 13l6 8H6z",
  text: "M4 8V4h16v4 M12 5v15M8 20h8",
  uploads: "M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5",
  background: "M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1 M3 16l6-6 5 5 3-3 4 4M15 7h1",
  brand: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  resize: "M14 3h7v7M3 14v7h7M21 3l-7 7M3 21l7-7",
  layers: "M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  properties: "M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6h4V4zM13 14v6h4v-6z",
  undo: "M9 4 3 10l6 6M3 10h11q7 0 7 9",
  redo: "M15 4l6 6-6 6M21 10H10q-7 0-7 9",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  present: "M4 3h16v13H4zM10 7l5 2.5-5 2.5zM12 16v5M8 21h8",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M6 6l12 12M6 18 18 6",
  copy: "M9 9h12v12H9zM15 6V3H3v12h3",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  unlock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0M12 15v2",
  eye: "M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  hidden: "M3 3l18 18M2 12q3-5 5-5M2 12q6 9 14 6M11 5q7-1 11 7l-3 4",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  check: "M4 12l5 5L20 6",
  rotate: "M20 10a8 8 0 1 0 0 5M20 4v6h-6",
  grid: "M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18",
  notes: "M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8m-8 4h4",
  alignLeft: "M4 5h16M4 10h10M4 15h16M4 20h10",
  alignCenter: "M4 5h16M7 10h10M4 15h16M7 20h10",
  alignRight: "M4 5h16M10 10h10M4 15h16M10 20h10",
};
export function Glyph({ name, size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Tool({ icon, label, children, className = "", ...props }) {
  return (
    <button type="button" title={label} aria-label={label} className={"ds-tool " + className} {...props}>
      {icon && <Glyph name={icon} />}
      {children}
    </button>
  );
}

export function NumberField({ label, value, onChange, min = -9999, max = 9999, step = 1 }) {
  const [draft, setDraft] = useState(null);
  return (
    <label className="ds-number">
      {label}
      <input
        type="number"
        aria-label={label}
        value={draft ?? Number(value.toFixed(2))}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const str = e.target.value;
          setDraft(str);
          if (str && +str >= min && +str <= max) onChange(+str);
        }}
        onBlur={() => {
          if (draft !== null && draft !== "") onChange(clamp(+draft, min, max));
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.target.blur();
        }}
      />
    </label>
  );
}

export function Color({ label, value, onChange }) {
  return (
    <label className="ds-color" title={label} style={{ background: value }}>
      <input
        type="color"
        aria-label={label}
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#3037ef"}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="ds-modal"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div>
        <div className="ds-row">
          <h2>{title}</h2>
          <Tool className="ds-end" label="Close" icon="close" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function CustomSize({ width = 1200, height = 900, action, onApply }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        onApply({ id: "custom", width: +data.get("width"), height: +data.get("height") });
      }}
    >
      <div className="ds-row">
        {["width", "height"].map((name) => (
          <label key={name} className="ds-dim">
            {name} (px)
            <input
              className="ds-input"
              required
              type="number"
              min={64}
              max={4096}
              name={name}
              defaultValue={name === "width" ? width : height}
            />
          </label>
        ))}
      </div>
      <button type="submit" className="ds-primary ds-fill">
        {action}
      </button>
    </form>
  );
}
