import { useRef, useEffect } from "react";

const icons = {
  workflow: "M3 3h7v6H3zM14 15h7v6h-7zM6 9v9h8M10 6h8v9",
  calculated: "M5 2h14v20H5zM8 6h8M8 11h1m3 0h1m3 0h.1M8 15h1m3 0h1m3 0v4M8 19h5",
  short_text: "M4 7V4h16v3M12 4v16m-4 0h8",
  long_text: "M3 5h18M3 10h18M3 15h18M3 20h11",
  email: "M3 5h18v14H3zM3 6l9 7 9-7",
  number: "M9 3 6 21M18 3l-3 18M4 9h17M3 15h17",
  select: "M3 4h18v16H3zM8 10l4 4 4-4",
  radio: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  checkbox: "M20 11v9H4V4h11M8 11l4 4 9-10",
  date: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2",
  rating: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  application: "M3 7h18v13H3zM9 7V4h6v3M3 12h18M12 11v3",
  brief: "M4 3h12l4 4v14H4zM8 9h5M8 13h8M8 17h6",
  plus: "M4 12h16M12 4v16",
  close: "M6 6l12 12M6 18 18 6",
  check: "M4 12l5 5L20 6",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  back: "M10 5l-7 7 7 7M3 12h18",
  go: "M4 12h16M13 5l7 7-7 7",
  external: "M14 3h7v7M21 3 10 14M9 4H4v16h16v-5",
  copy: "M9 9h12v12H9zM15 6V3H3v12h3",
  link: "M9 15l6-6M10 7l2-2a5 5 0 1 1 7 7l-2 2M7 10l-2 2a5 5 0 1 0 7 7l2-2",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  responses: "M3 20h18M6 16v-5m6 5V4m6 12V8",
  preview: "M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  settings: "M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6h4V4zM13 14v6h4v-6z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12",
  undo: "M9 4 3 10l6 6M3 10h11q7 0 7 9",
  redo: "M15 4l6 6-6 6M21 10H10q-7 0-7 9",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  more: "M5 12h.1M12 12h.1M19 12h.1",
  drag: "M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1",
  refresh: "M20 10a8 8 0 1 0 0 5M20 4v6h-6",
  palette: "M12 3a9 9 0 0 0 0 18q2 0 1-3t3-3q6 0 5-5a9 9 0 0 0-9-7M7 12h.5M10 8h.5M15 8h.5",
};
export function FIcon({ name, size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={["drag", "more"].includes(name) ? 3.4 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
export function Action({ icon, label, className = "", children, ...props }) {
  return (
    <button type="button" className={"fm-btn " + className} title={label} aria-label={label} {...props}>
      {icon && <FIcon name={icon} />}
      {children}
    </button>
  );
}
export function Dialog({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="fm-dialog"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="fm-row">
          <h2>{title}</h2>
          <Action icon="close" label="Close" className="fm-end" onClick={close} />
        </div>
        {children}
      </section>
    </dialog>
  );
}
export const plural = (n, unit) => n + " " + unit + (n === 1 ? "" : "s");
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="fm-search">
      <FIcon name="search" />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function FormArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 340 202" className="fm-art">
      <circle cx="170" cy="147" r="139" fill="#ffffff0b" />
      <circle cx="170" cy="147" r="106" fill="#ffffff0c" />
      <g transform="rotate(14 208 115)">
        <rect x="132" y="27" width="148" height="201" rx="16" fill="#ada2ff" />
        <path d="M158 56h93M158 74h61" stroke="#8273de" strokeWidth="8" strokeLinecap="round" />
      </g>
      <g transform="rotate(-10 148 114)">
        <rect x="65" y="31" width="166" height="203" rx="15" fill="#fff" />
        <rect x="83" y="51" width="109" height="12" rx="6" fill="#252451" />
        <rect x="83" y="74" width="74" height="6" rx="3" fill="#c6ccee" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={"translate(84 " + (100 + i * 32) + ")"}>
            <rect width="18" height="18" rx="5" fill={i === 2 ? "#eaebf9" : "#6551ed"} />
            {i !== 2 && (
              <path d="M4 9l4 4 6-8" stroke="white" fill="none" strokeWidth="2.5" strokeLinecap="round" />
            )}
            <rect x="29" y="5" width={i === 1 ? 66 : 88} height="8" rx="4" fill="#d9ddf6" />
          </g>
        ))}
      </g>
      <g transform="rotate(9 255 145)">
        <rect x="190" y="114" width="124" height="57" rx="14" fill="#ffda77" />
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            transform={"translate(" + (205 + i * 34) + " 130) scale(1.05)"}
            d={icons.rating}
            fill="#493081"
          />
        ))}
      </g>
      <path
        d="M37 56Q38 76 58 77 38 79 37 99 35 79 15 77 35 76 37 56M287 17Q288 31 302 32 288 33 287 47 286 33 272 32 286 31 287 17"
        fill="#a5fbe1"
      />
    </svg>
  );
}
