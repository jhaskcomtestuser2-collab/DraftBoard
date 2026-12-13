import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Artwork, Preview } from "./StudioArtwork";
import { Modal } from "./StudioControls";

export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

async function serialize(svg, width, height, transparent) {
  const clone = svg.cloneNode(true);
  clone.setAttribute("width", width);
  clone.setAttribute("height", height);
  if (transparent) clone.querySelector("foreignObject > div").style.background = "transparent";
  for (const img of clone.querySelectorAll("img")) {
    try {
      if (!img.src.startsWith("data:image/")) {
        const response = await fetch(img.src, { credentials: "omit" });
        if (!response.ok) throw new Error();
        img.src = await readImageFile(await response.blob());
      }
      await img.decode();
    } catch {
      throw new Error(
        "Could not embed " + (img.alt || "an image") + ". Upload the image from your device and try again.",
      );
    }
  }
  return new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" });
}

async function rasterize(svg, width, height, type) {
  const img = new Image();
  img.src = await readImageFile(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (type === "jpg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Choose a smaller resolution."))),
      type === "jpg" ? "image/jpeg" : "image/png",
      0.95,
    ),
  );
}

export default function StudioExport({ design, index, onClose }) {
  const [type, setType] = useState("png");
  const [scale, setScale] = useState(1);
  const [transparent, setTransparent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef(null);
  const { width, height, title, pages } = design;
  const print = type === "pdf",
    raster = type === "png" || type === "jpg";
  async function download() {
    setBusy(true);
    setError("");
    try {
      await document.fonts.ready;
      if (print) {
        await Promise.all([...document.querySelectorAll(".ds-print img")].map((img) => img.decode()));
        window.print();
        return;
      }
      const svg = await serialize(
        ref.current.querySelector("svg"),
        width,
        height,
        transparent && type !== "jpg",
      );
      const blob = raster ? await rasterize(svg, width * scale, height * scale, type) : svg;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download =
        (title.trim() || "Design").replace(/[\\/:*?"<>|]/g, "_") +
        (pages.length > 1 ? "-" + (index + 1) : "") +
        "." +
        type;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      onClose();
    } catch (err) {
      setError(err.message || "Download failed. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Download" onClose={onClose}>
      <div className="ds-export" ref={ref}>
        <Preview page={pages[index]} width={width} height={height} />
      </div>
      <p>{print ? "All pages (" + pages.length + ")" : "Page " + (index + 1) + " of " + pages.length}</p>
      <label>
        File type
        <select
          className="ds-input"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setError("");
          }}
        >
          <option value="png">PNG image</option>
          <option value="jpg">JPG image</option>
          <option value="svg">SVG for browsers</option>
          <option value="pdf">PDF · Print all pages</option>
        </select>
      </label>
      {raster && (
        <label>
          Resolution
          <select className="ds-input" value={scale} onChange={(e) => setScale(+e.target.value)}>
            {[1, 2, 3]
              .filter((n) => n === 1 || width * height * n * n <= 32000000)
              .map((n) => (
                <option key={n} value={n}>
                  {n}× · {width * n} × {height * n} px
                </option>
              ))}
          </select>
        </label>
      )}
      {(type === "png" || type === "svg") && (
        <label className="ds-row">
          <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />{" "}
          Transparent background
        </label>
      )}
      {type === "svg" && <p>Uses embedded HTML for text and effects. Open in a browser for best results.</p>}
      {print && <p>Choose Save as PDF in the print dialog.</p>}
      {error && <p role="alert">{error}</p>}
      <button className="ds-primary ds-fill" disabled={busy} onClick={download}>
        {busy ? "Preparing…" : print ? "Open print dialog" : "Download " + type.toUpperCase()}
      </button>
      {print &&
        createPortal(
          <div className="ds-print">
            <style>{`@media print {
        @page {size:${width}px ${height}px; margin:0}
        html,body {display:block!important;overflow:visible!important;height:auto!important;margin:0!important}
        body > :not(.ds-print){display:none!important}
        .ds-print{display:block!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}
        .ds-print > div:not(:last-child){break-after:page}
        dialog::backdrop{display:none}
      }`}</style>
            {pages.map((p) => (
              <Artwork key={p.id} page={p} width={width} height={height} />
            ))}
          </div>,
          document.body,
        )}
    </Modal>
  );
}
