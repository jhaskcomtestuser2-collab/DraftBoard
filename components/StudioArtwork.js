import { memo, useEffect, useRef } from "react";
import { templatePage } from "../lib/studioTemplateLibrary";

function radial(points, radius) {
  return (
    "polygon(" +
    Array.from({ length: points }, (_, i) => {
      const a = (i * 2 * Math.PI) / points;
      const r = radius(i, a);
      return (50 + Math.sin(a) * r).toFixed(3) + "% " + (50 - Math.cos(a) * r).toFixed(3) + "%";
    }).join(",") +
    ")"
  );
}

export const CLIPS = {
  flower: radial(400, (_, a) => 40 + 10 * Math.cos(10 * a)),
  spark: radial(
    100,
    (_, a) => 50 / (Math.abs(Math.sin(a)) ** 0.66 + Math.abs(Math.cos(a)) ** 0.66) ** (1 / 0.66),
  ),
  burst: radial(32, (i) => (i % 2 ? 33 : 50)),
  star: radial(10, (i) => (i % 2 ? 21 : 50)),
  triangle: "polygon(50% 0, 100% 100%, 0 100%)",
  diamond: "polygon(50% 0,100% 50%,50% 100%,0 50%)",
};

export function boxStyle(el) {
  return {
    position: "absolute",
    left: el.x,
    top: el.y,
    width: el.width,
    height: el.height,
    transform: "rotate(" + (el.rotation || 0) + "deg)",
  };
}

export function textStyle(el) {
  const color = el.color || "#141413";
  return {
    fontFamily: el.fontFamily || "system-ui, sans-serif",
    fontSize: el.fontSize || 32,
    fontWeight: el.fontWeight || 600,
    fontStyle: el.fontStyle || "normal",
    textDecoration: el.textDecoration || "none",
    textAlign: el.textAlign || "center",
    lineHeight: el.lineHeight || 1.2,
    letterSpacing: el.letterSpacing || 0,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    color: el.effect === "outline" ? "transparent" : color,
    WebkitTextStroke: el.effect === "outline" ? "2px " + color : undefined,
    textShadow:
      el.effect === "neon"
        ? "0 0 10px " + color + ", 0 0 24px " + color
        : el.effect === "shadow"
          ? "0 4px 14px #0005"
          : undefined,
  };
}

const full = { width: "100%", height: "100%", boxSizing: "border-box" };

function InlineText({ el, onText, finish }) {
  const ref = useRef(null);
  const initial = useRef(el.text);
  useEffect(() => {
    const node = ref.current;
    node.textContent = initial.current;
    node.focus();
    window.getSelection()?.selectAllChildren(node);
  }, []);
  return (
    <div
      ref={ref}
      role="textbox"
      aria-label="Edit text"
      contentEditable="plaintext-only"
      style={{ width: "100%", outline: "none", userSelect: "text", cursor: "text", caretColor: el.color }}
      onInput={(e) => onText(e.currentTarget.innerText)}
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={finish}
      onKeyDown={(e) => {
        if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) e.currentTarget.blur();
      }}
    />
  );
}

export function ArtworkItem({ el, editing, onText, finish }) {
  if (el.type === "shape") {
    return (
      <div
        style={{
          ...full,
          background: el.fill || "#fff",
          border: (el.strokeWidth || 0) + "px solid " + (el.stroke || "transparent"),
          borderRadius:
            el.shape === "circle" ? "50%" : el.shape === "arch" ? "50% 50% 0 0" : (el.borderRadius ?? 12),
          clipPath: CLIPS[el.shape],
        }}
      />
    );
  }
  if (el.type === "image") {
    return (
      <div style={{ ...full, overflow: "hidden", borderRadius: el.borderRadius || 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={el.name || ""}
          draggable={false}
          src={el.src}
          style={{
            ...full,
            display: "block",
            objectFit: el.fit || "cover",
            objectPosition: (el.cropX ?? 50) + "% " + (el.cropY ?? 50) + "%",
            transform: "scale(" + (el.flipH ? -1 : 1) + "," + (el.flipV ? -1 : 1) + ")",
            filter:
              "brightness(" +
              (el.brightness ?? 100) +
              "%) contrast(" +
              (el.contrast ?? 100) +
              "%) saturate(" +
              (el.saturate ?? 100) +
              "%) blur(" +
              (el.blur || 0) +
              "px) grayscale(" +
              (el.grayscale || 0) +
              "%)",
          }}
        />
      </div>
    );
  }
  return (
    <div
      style={{
        ...full,
        ...textStyle(el),
        display: "flex",
        alignItems: "center",
        backgroundColor: el.bgPill || "transparent",
        borderRadius: 16,
      }}
    >
      {editing ? (
        <InlineText el={el} onText={onText} finish={finish} />
      ) : (
        <div style={{ width: "100%" }}>{el.text}</div>
      )}
    </div>
  );
}

export function pageStyle(page, width, height) {
  const bg = page.background || "#fff";
  const image = bg.includes("gradient(") || bg.startsWith("url(");
  return {
    position: "relative",
    width,
    height,
    overflow: "hidden",
    backgroundColor: image ? "#fff" : bg,
    backgroundImage: image ? bg : "none",
    backgroundSize: page.backgroundSize || "auto",
  };
}

export function Artwork({ page, width, height, animate = false }) {
  return (
    <div xmlns="http://www.w3.org/1999/xhtml" style={pageStyle(page, width, height)}>
      {page.elements
        ?.filter((el) => el.visible !== false)
        .map((el) => (
          <div key={el.id} style={{ ...boxStyle(el), opacity: el.opacity ?? 1 }}>
            <div style={full} className={animate ? "ds-anim-" + el.animation : undefined}>
              <ArtworkItem el={el} />
            </div>
          </div>
        ))}
    </div>
  );
}

export const Preview = memo(function Preview({ page, width, height, animate = false }) {
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox={"0 0 " + width + " " + height}
      style={{ display: "block", pointerEvents: "none" }}
    >
      <foreignObject width={width} height={height}>
        <Artwork page={page} width={width} height={height} animate={animate} />
      </foreignObject>
    </svg>
  );
});

export const TemplatePreview = memo(function TemplatePreview({ tpl, format }) {
  return <Preview page={templatePage(tpl, format)} width={format.width} height={format.height} />;
});
