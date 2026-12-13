"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  STUDIO_ELEMENT_CATEGORIES,
  STUDIO_ELEMENTS,
} from "../lib/studioElements";
import {
  DEFAULT_BRAND_KIT,
  STUDIO_FORMATS,
  STUDIO_GRADIENTS,
} from "../lib/studioPresets";
import { BrandMark, IconTrash } from "./Icons";
import StudioPresenterOverlay from "./StudioPresenterOverlay";

const LEFT_TABS = [
  { id: "templates", label: "Templates" },
  { id: "elements", label: "Elements" },
  { id: "text", label: "Text" },
  { id: "uploads", label: "Uploads" },
  { id: "bg", label: "Bg" },
  { id: "brand", label: "Brand" },
  { id: "resize", label: "Resize" },
  { id: "layers", label: "Layers" },
];

function TabIcon({ id, className = "h-4 w-4" }) {
  if (id === "templates") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
        <rect x="3" y="3" width="18" height="7" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
        <rect x="13" y="13" width="8" height="8" rx="2" />
      </svg>
    );
  }
  if (id === "uploads") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
      </svg>
    );
  }
  if (id === "elements") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <circle cx="17" cy="7" r="4" />
        <path d="M12 13l5 8H7l5-8z" />
      </svg>
    );
  }
  if (id === "text") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
        <path d="M4 6h16M12 6v13M8 19h8" />
      </svg>
    );
  }
  if (id === "bg") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M3 16l5-5 4 4 4-4 5 5" />
      </svg>
    );
  }
  if (id === "brand") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  if (id === "resize") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 13l9 5 9-5" />
    </svg>
  );
}

function makeId(prefix = "el") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function getTextEffectStyle(el) {
  if (el.effect === "shadow") return { textShadow: "0 4px 14px rgba(0,0,0,0.28)" };
  if (el.effect === "neon") {
    const glow = el.color || "#2f55ff";
    return { textShadow: `0 0 10px ${glow}, 0 0 24px ${glow}` };
  }
  if (el.effect === "outline") {
    return {
      color: "transparent",
      WebkitTextStroke: `2px ${el.color || "#141413"}`,
    };
  }
  return {};
}

export default function StudioEditorClient({ designId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved");
  const [title, setTitle] = useState("Untitled Design");
  const [formatId, setFormatId] = useState("slide-16-9");
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [pages, setPages] = useState([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [leftTab, setLeftTab] = useState("elements");
  const [zoom, setZoom] = useState(0.55);
  const [snapGuides, setSnapGuides] = useState({ x: null, y: null });
  const [presentOpen, setPresentOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [transparentExport, setTransparentExport] = useState(false);
  const [elementQuery, setElementQuery] = useState("");
  const [elementCat, setElementCat] = useState("All");
  const [uploads, setUploads] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [brandKit, setBrandKit] = useState(() => {
    if (typeof window === "undefined") return DEFAULT_BRAND_KIT;
    try {
      const saved = window.localStorage.getItem("draftboard:brandKit");
      return saved ? { ...DEFAULT_BRAND_KIT, ...JSON.parse(saved) } : DEFAULT_BRAND_KIT;
    } catch {
      return DEFAULT_BRAND_KIT;
    }
  });

  const dragRef = useRef(null);
  const saveTimerRef = useRef(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/studio/${designId}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Design not found");
        return json.design;
      })
      .then((d) => {
        if (!active) return;
        setTitle(d.title || "Untitled Design");
        setFormatId(d.formatId || "slide-16-9");
        setWidth(d.width || 1280);
        setHeight(d.height || 720);
        setPages(d.pages || []);
        const autoZoom = Math.min(620 / (d.width || 1280), 420 / (d.height || 720));
        setZoom(Math.max(0.2, Math.min(1, Number(autoZoom.toFixed(2)))));
        setError("");
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [designId]);

  const scheduleSave = useCallback(
    (nextTitle, nextFormatId, nextW, nextH, nextPages) => {
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`/api/studio/${designId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: nextTitle,
              formatId: nextFormatId,
              width: nextW,
              height: nextH,
              pages: nextPages,
            }),
          });
          setSaveState(res.ok ? "saved" : "error");
        } catch {
          setSaveState("error");
        }
      }, 450);
    },
    [designId]
  );

  const page = pages[pageIndex] || { id: "", name: "Page 1", background: "#faf9f6", elements: [] };
  const elements = page.elements || [];
  const selected = elements.find((el) => el.id === selectedId) || null;

  const commitPages = (nextPages, skipHistory = false) => {
    if (!skipHistory) {
      setPast((prev) => [...prev.slice(-29), pages]);
      setFuture([]);
    }
    setPages(nextPages);
    scheduleSave(title, formatId, width, height, nextPages);
  };

  const undo = useCallback(() => {
    if (past.length === 0) return;
    const prevPages = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [pages, ...f.slice(0, 29)]);
    setPages(prevPages);
    scheduleSave(title, formatId, width, height, prevPages);
  }, [formatId, height, pages, past, scheduleSave, title, width]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const nextPages = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-29), pages]);
    setPages(nextPages);
    scheduleSave(title, formatId, width, height, nextPages);
  }, [formatId, future, height, pages, scheduleSave, title, width]);

  const applyStudioTemplate = (tplId) => {
    const cx = Math.round(width / 2);
    const cy = Math.round(height / 2);
    let bg = "#faf9f6";
    let els = [];
    if (tplId === "announcement") {
      bg = "linear-gradient(135deg, #2f55ff 0%, #4f46e5 100%)";
      els = [
        { id: makeId(), name: "Tag", type: "text", text: "NEW LAUNCH", x: cx - 120, y: Math.round(height * 0.24), width: 240, height: 48, fontSize: 20, fontWeight: 700, color: "#141413", textAlign: "center", letterSpacing: 2, lineHeight: 1.1, effect: "none", bgPill: "#ffffff", opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
        { id: makeId(), name: "Headline", type: "text", text: "Ship faster with Draftboard", x: Math.round(width * 0.1), y: cy - 60, width: Math.round(width * 0.8), height: 120, fontSize: Math.round(Math.min(width, height) * 0.11), fontWeight: 800, color: "#ffffff", textAlign: "center", letterSpacing: -2, lineHeight: 1.05, effect: "shadow", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
        { id: makeId(), name: "Subtitle", type: "text", text: "Docs, canvas, databases, and design studio in one calm workspace.", x: Math.round(width * 0.16), y: cy + 80, width: Math.round(width * 0.68), height: 60, fontSize: Math.round(Math.min(width, height) * 0.036), fontWeight: 400, color: "#dbeafe", textAlign: "center", letterSpacing: 0, lineHeight: 1.4, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
      ];
    } else if (tplId === "quote") {
      bg = "#141413";
      els = [
        { id: makeId(), name: "Quote Mark", type: "text", text: "“", x: cx - 50, y: Math.round(height * 0.12), width: 100, height: 100, fontSize: 120, fontWeight: 700, color: "#f59e0b", textAlign: "center", letterSpacing: 0, lineHeight: 1, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
        { id: makeId(), name: "Quote Text", type: "text", text: "Good design is as little design as possible.", x: Math.round(width * 0.12), y: cy - 60, width: Math.round(width * 0.76), height: 140, fontSize: Math.round(Math.min(width, height) * 0.075), fontWeight: 600, color: "#faf9f6", textAlign: "center", letterSpacing: -1, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
        { id: makeId(), name: "Author", type: "text", text: "— Dieter Rams", x: cx - 160, y: Math.round(height * 0.72), width: 320, height: 48, fontSize: 22, fontWeight: 500, color: "#a8a29e", textAlign: "center", letterSpacing: 1, lineHeight: 1.2, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
      ];
    } else if (tplId === "metrics") {
      bg = "#ffffff";
      els = [
        { id: makeId(), name: "Card 1", type: "shape", shape: "rect", x: Math.round(width * 0.08), y: cy - 110, width: Math.round(width * 0.25), height: 220, fill: "#faf9f6", stroke: "#e7e5e4", strokeWidth: 2, borderRadius: 24, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
        { id: makeId(), name: "Card 2", type: "shape", shape: "rect", x: Math.round(width * 0.375), y: cy - 110, width: Math.round(width * 0.25), height: 220, fill: "#2f55ff", stroke: "transparent", strokeWidth: 0, borderRadius: 24, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
        { id: makeId(), name: "Card 3", type: "shape", shape: "rect", x: Math.round(width * 0.67), y: cy - 110, width: Math.round(width * 0.25), height: 220, fill: "#faf9f6", stroke: "#e7e5e4", strokeWidth: 2, borderRadius: 24, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
        { id: makeId(), name: "Stat 1", type: "text", text: "84+\nTemplates", x: Math.round(width * 0.08), y: cy - 70, width: Math.round(width * 0.25), height: 140, fontSize: Math.round(Math.min(width, height) * 0.06), fontWeight: 700, color: "#141413", textAlign: "center", letterSpacing: -1, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
        { id: makeId(), name: "Stat 2", type: "text", text: "308+\nElements", x: Math.round(width * 0.375), y: cy - 70, width: Math.round(width * 0.25), height: 140, fontSize: Math.round(Math.min(width, height) * 0.06), fontWeight: 700, color: "#ffffff", textAlign: "center", letterSpacing: -1, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
        { id: makeId(), name: "Stat 3", type: "text", text: "70+\nFonts", x: Math.round(width * 0.67), y: cy - 70, width: Math.round(width * 0.25), height: 140, fontSize: Math.round(Math.min(width, height) * 0.06), fontWeight: 700, color: "#141413", textAlign: "center", letterSpacing: -1, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      ];
    } else {
      bg = "radial-gradient(circle at 20% 20%, #2f55ff 0%, #0f172a 75%)";
      els = [
        { id: makeId(), name: "Title", type: "text", text: "HOW TO BUILD FAST", x: Math.round(width * 0.08), y: cy - 90, width: Math.round(width * 0.56), height: 180, fontSize: Math.round(Math.min(width, height) * 0.11), fontWeight: 900, color: "#ffffff", textAlign: "left", letterSpacing: -2, lineHeight: 1.0, effect: "shadow", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
        { id: makeId(), name: "Highlight Pill", type: "text", text: "2026 GUIDE", x: Math.round(width * 0.08), y: cy + 100, width: 220, height: 52, fontSize: 20, fontWeight: 800, color: "#141413", textAlign: "center", letterSpacing: 1.5, lineHeight: 1.1, effect: "none", bgPill: "#f59e0b", opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
        { id: makeId(), name: "Accent Circle", type: "shape", shape: "circle", x: Math.round(width * 0.68), y: cy - 130, width: 260, height: 260, fill: "#2f55ff", stroke: "#60a5fa", strokeWidth: 4, borderRadius: 999, opacity: 0.9, rotation: 0, visible: true, locked: false, animation: "pop" },
      ];
    }
    updateCurrentPage({ background: bg, backgroundSize: "auto", elements: els });
    setSelectedId(null);
  };

  const updateCurrentPage = (patch) => {
    const nextPages = pages.map((p, idx) => (idx === pageIndex ? { ...p, ...patch } : p));
    commitPages(nextPages);
  };

  const updateElement = (id, patch) => {
    const nextElements = elements.map((el) => (el.id === id ? { ...el, ...patch } : el));
    updateCurrentPage({ elements: nextElements });
  };

  const addElement = (el) => {
    updateCurrentPage({ elements: [...elements, el] });
    setSelectedId(el.id);
  };

  const deleteElement = (id) => {
    updateCurrentPage({ elements: elements.filter((el) => el.id !== id) });
    if (selectedId === id) setSelectedId(null);
  };

  const moveLayer = (id, dir) => {
    const idx = elements.findIndex((el) => el.id === id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= elements.length) return;
    const copy = [...elements];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    updateCurrentPage({ elements: copy });
  };

  const duplicateElement = (el) => {
    const copy = {
      ...el,
      id: makeId("el"),
      name: `${el.name || el.type} Copy`,
      x: el.x + 24,
      y: el.y + 24,
    };
    addElement(copy);
  };

  const magicResize = (fmt) => {
    const sx = fmt.width / width;
    const sy = fmt.height / height;
    const nextPages = pages.map((p) => ({
      ...p,
      elements: (p.elements || []).map((el) => ({
        ...el,
        x: Math.round(el.x * sx),
        y: Math.round(el.y * sy),
        width: Math.max(40, Math.round(el.width * sx)),
        height: Math.max(32, Math.round(el.height * sy)),
        fontSize: el.fontSize
          ? Math.max(12, Math.round(el.fontSize * Math.min(sx, sy)))
          : el.fontSize,
      })),
    }));
    setFormatId(fmt.id);
    setWidth(fmt.width);
    setHeight(fmt.height);
    setPages(nextPages);
    const autoZoom = Math.min(720 / fmt.width, 460 / fmt.height);
    setZoom(Math.max(0.2, Math.min(1, Number(autoZoom.toFixed(2)))));
    scheduleSave(title, fmt.id, fmt.width, fmt.height, nextPages);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const src = reader.result;
        const name = file.name || "Image";
        setUploads((prev) => [{ id: makeId("up"), name, src }, ...prev]);
        addElement({
          id: makeId("img"),
          name,
          type: "image",
          src,
          x: Math.round(width / 2 - 180),
          y: Math.round(height / 2 - 130),
          width: 360,
          height: 260,
          borderRadius: 12,
          brightness: 100,
          contrast: 100,
          saturate: 100,
          blur: 0,
          grayscale: 0,
          flipH: false,
          flipV: false,
          opacity: 1,
          rotation: 0,
          visible: true,
          locked: false,
          animation: "fade",
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Smart Snap Dragging & Resizing
  const handleStagePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;

    if (drag.type === "resize") {
      updateElement(drag.id, {
        width: Math.max(40, Math.round(drag.originW + dx)),
        height: Math.max(30, Math.round(drag.originH + dy)),
      });
      return;
    }

    let nx = drag.originX + dx;
    let ny = drag.originY + dy;
    let guideX = null;
    let guideY = null;
    const SNAP = 10;

    const elCx = nx + drag.w / 2;
    const elCy = ny + drag.h / 2;
    if (Math.abs(elCx - width / 2) < SNAP) {
      nx = width / 2 - drag.w / 2;
      guideX = width / 2;
    }
    if (Math.abs(elCy - height / 2) < SNAP) {
      ny = height / 2 - drag.h / 2;
      guideY = height / 2;
    }

    for (const other of elements) {
      if (other.id === drag.id || other.visible === false) continue;
      if (Math.abs(nx - other.x) < SNAP) {
        nx = other.x;
        guideX = other.x;
      }
      if (Math.abs(ny - other.y) < SNAP) {
        ny = other.y;
        guideY = other.y;
      }
    }

    setSnapGuides({ x: guideX, y: guideY });
    updateElement(drag.id, { x: Math.round(nx), y: Math.round(ny) });
  };

  const handleStagePointerUp = () => {
    dragRef.current = null;
    setSnapGuides({ x: null, y: null });
  };

  const exportSvgString = () => {
    const bgRect = transparentExport
      ? ""
      : `<rect width="${width}" height="${height}" fill="${
          String(page.background || "").startsWith("#") ? page.background : "#ffffff"
        }" />`;
    const body = elements
      .filter((el) => el.visible !== false)
      .map((el) => {
        if (el.type === "shape") {
          const rx = el.shape === "circle" ? Math.min(el.width, el.height) / 2 : el.borderRadius ?? 12;
          return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${el.fill || "#ffffff"}" stroke="${el.stroke || "none"}" stroke-width="${el.strokeWidth || 0}" opacity="${el.opacity ?? 1}" />`;
        }
        if (el.type === "text") {
          const safe = String(el.text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          return `<text x="${el.x + el.width / 2}" y="${el.y + el.height / 2}" text-anchor="middle" dominant-baseline="middle" font-size="${el.fontSize || 28}" font-weight="${el.fontWeight || 600}" fill="${el.color || "#141413"}" font-family="system-ui, sans-serif">${safe}</text>`;
        }
        return "";
      })
      .join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${bgRect}${body}</svg>`;
  };

  const downloadSvg = () => {
    const blob = new Blob([exportSvgString()], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9-_]+/gi, "_")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const downloadRaster = (mime = "image/png", ext = "png") => {
    const svgBlob = new Blob([exportSvgString()], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!transparentExport && mime === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0);
      const a = document.createElement("a");
      a.href = canvas.toDataURL(mime, 0.95);
      a.download = `${title.replace(/[^a-z0-9-_]+/gi, "_")}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
    setExportOpen(false);
  };

  const saveBrandColor = (color) => {
    const next = {
      ...brandKit,
      colors: Array.from(new Set([color, ...brandKit.colors])).slice(0, 10),
    };
    setBrandKit(next);
    window.localStorage.setItem("draftboard:brandKit", JSON.stringify(next));
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Loading Design Studio…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <p className="text-sm text-rose-600">{error}</p>
        <Link href="/dashboard/studio" className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-medium">
          Back to Design Studio
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
      {/* Top Bar */}
      <header className="z-30 flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/dashboard/studio" title="Back to Design Studio">
            <BrandMark className="h-6 w-6" />
          </Link>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              scheduleSave(next, formatId, width, height, pages);
            }}
            className="min-w-0 max-w-xs rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold outline-none hover:border-border focus:border-accent"
          />
          <span className="hidden rounded bg-surface-muted px-2 py-0.5 font-mono text-[10px] text-muted sm:inline-block">
            {width}×{height}
          </span>
          <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 sm:inline-block">
            {saveState === "saving" ? "Saving…" : saveState === "error" ? "Error" : "Saved"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={undo}
            title="Undo"
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs hover:bg-surface-muted disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={redo}
            title="Redo"
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs hover:bg-surface-muted disabled:opacity-40"
          >
            Redo
          </button>
          <button
            type="button"
            onClick={() => setPresentOpen(true)}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-surface-muted"
          >
            Present
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-surface hover:opacity-90"
            >
              Export
            </button>
            {exportOpen && (
              <div className="absolute right-0 top-full z-40 mt-1.5 w-56 rounded-2xl border border-border bg-surface p-2 text-xs shadow-xl">
                <label className="mb-1.5 flex items-center justify-between rounded-lg bg-background px-2.5 py-1.5 text-[11px]">
                  <span>Transparent background</span>
                  <input
                    type="checkbox"
                    checked={transparentExport}
                    onChange={(e) => setTransparentExport(e.target.checked)}
                    className="accent-accent"
                  />
                </label>
                <button type="button" onClick={() => downloadRaster("image/png", "png")} className="block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-surface-muted">PNG (High-res)</button>
                <button type="button" onClick={() => downloadRaster("image/jpeg", "jpg")} className="block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-surface-muted">JPG</button>
                <button type="button" onClick={downloadSvg} className="block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-surface-muted">SVG (Vector)</button>
                <button type="button" onClick={() => { setExportOpen(false); window.print(); }} className="block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-surface-muted">PDF Print</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Canva-Style Vertical Icon Rail + Tool Drawer */}
        <aside className="flex shrink-0 border-r border-border bg-surface">
          {/* Icon Rail */}
          <nav
            aria-label="Studio tools"
            className="flex w-[68px] shrink-0 flex-col items-center gap-1 border-r border-border bg-[#faf9f6] py-2.5"
          >
            {LEFT_TABS.map((tab) => {
              const active = leftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id)}
                  className={`flex w-14 flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition ${
                    active
                      ? "bg-accent-soft text-accent shadow-xs"
                      : "text-muted hover:bg-surface-muted hover:text-foreground"
                  }`}
                >
                  <TabIcon id={tab.id} className="h-[18px] w-[18px]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content Panel */}
          <div className="w-60 overflow-y-auto p-3.5 text-xs">
            {leftTab === "templates" && (
              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  One-Click Layouts
                </p>
                {[
                  { id: "announcement", title: "Bold Announcement", bg: "linear-gradient(135deg,#2f55ff,#4f46e5)" },
                  { id: "thumbnail", title: "YouTube Thumbnail", bg: "radial-gradient(circle at 20% 20%,#2f55ff,#0f172a)" },
                  { id: "quote", title: "Minimal Dark Quote", bg: "#141413" },
                  { id: "metrics", title: "3-Card Metrics Spotlight", bg: "#faf9f6" },
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyStudioTemplate(tpl.id)}
                    className="group w-full overflow-hidden rounded-xl border border-border text-left transition hover:border-accent"
                  >
                    <div
                      className="flex h-16 items-center justify-center border-b border-border/50 px-3 text-[11px] font-bold tracking-tight"
                      style={{
                        background: tpl.bg,
                        color: tpl.id === "metrics" ? "#141413" : "#ffffff",
                      }}
                    >
                      {tpl.title}
                    </div>
                    <div className="flex items-center justify-between bg-surface px-2.5 py-1.5 text-[10px]">
                      <span className="font-medium text-foreground">{tpl.title}</span>
                      <span className="text-accent opacity-0 transition group-hover:opacity-100">Apply</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {leftTab === "uploads" && (
              <div className="space-y-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Upload Media
                </p>
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full rounded-xl bg-foreground py-2.5 font-medium text-surface hover:opacity-90"
                >
                  Choose Image File
                </button>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const src = imageUrlInput.trim();
                    if (!src) return;
                    setUploads((prev) => [{ id: makeId("up"), name: "Web Image", src }, ...prev]);
                    addElement({
                      id: makeId("img"),
                      name: "Web Image",
                      type: "image",
                      src,
                      x: Math.round(width / 2 - 180),
                      y: Math.round(height / 2 - 130),
                      width: 360,
                      height: 260,
                      borderRadius: 12,
                      brightness: 100,
                      contrast: 100,
                      saturate: 100,
                      blur: 0,
                      grayscale: 0,
                      flipH: false,
                      flipV: false,
                      opacity: 1,
                      rotation: 0,
                      visible: true,
                      locked: false,
                      animation: "fade",
                    });
                    setImageUrlInput("");
                  }}
                  className="space-y-1.5"
                >
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Paste image URL…"
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] outline-none focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-lg border border-border py-1.5 text-[11px] font-medium hover:bg-surface-muted"
                  >
                    Add from URL
                  </button>
                </form>

                {uploads.length > 0 && (
                  <>
                    <p className="pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Recent Uploads
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {uploads.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            addElement({
                              id: makeId("img"),
                              name: u.name,
                              type: "image",
                              src: u.src,
                              x: Math.round(width / 2 - 160),
                              y: Math.round(height / 2 - 110),
                              width: 320,
                              height: 220,
                              borderRadius: 12,
                              brightness: 100,
                              contrast: 100,
                              saturate: 100,
                              blur: 0,
                              grayscale: 0,
                              flipH: false,
                              flipV: false,
                              opacity: 1,
                              rotation: 0,
                              visible: true,
                              locked: false,
                              animation: "fade",
                            })
                          }
                          className="overflow-hidden rounded-lg border border-border hover:border-accent"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={u.src} alt={u.name} className="h-16 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {leftTab === "elements" && (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={elementQuery}
                  onChange={(e) => setElementQuery(e.target.value)}
                  placeholder={`Search ${STUDIO_ELEMENTS.length} elements…`}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] outline-none focus:border-accent"
                />
                <div className="flex flex-wrap gap-1">
                  {STUDIO_ELEMENT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setElementCat(cat)}
                      className={`rounded-full px-2 py-0.5 text-[9px] font-medium transition ${
                        elementCat === cat
                          ? "bg-foreground text-surface"
                          : "bg-surface-muted text-muted hover:text-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_ELEMENTS.filter((item) => {
                    const matchCat = elementCat === "All" || item.category === elementCat;
                    const q = elementQuery.trim().toLowerCase();
                    const matchQ =
                      !q ||
                      item.name.toLowerCase().includes(q) ||
                      item.category.toLowerCase().includes(q);
                    return matchCat && matchQ;
                  }).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        addElement({
                          id: makeId(),
                          name: item.name,
                          x: Math.round(width / 2 - (item.props.width || 180) / 2),
                          y: Math.round(height / 2 - (item.props.height || 100) / 2),
                          opacity: 1,
                          rotation: 0,
                          visible: true,
                          locked: false,
                          animation: "pop",
                          ...item.props,
                        })
                      }
                      className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-2 py-2.5 transition hover:border-accent hover:bg-surface"
                    >
                      <div className="flex h-8 w-full items-center justify-center">
                        {item.previewText ? (
                          <span className="rounded bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-foreground">
                            {item.previewText}
                          </span>
                        ) : (
                          <div
                            className="h-6 w-10"
                            style={item.previewStyle}
                          />
                        )}
                      </div>
                      <span className="truncate text-[10px] font-medium text-foreground">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
                <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </div>
            )}

            {leftTab === "text" && (
              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Click to add text
                </p>
                <button
                  type="button"
                  onClick={() => addElement({ id: makeId(), name: "Heading", type: "text", text: "Bold Heading", x: 120, y: 140, width: 520, height: 100, fontSize: 64, fontWeight: 800, color: "#141413", textAlign: "left", letterSpacing: -2, lineHeight: 1.05, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" })}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-3 text-left text-lg font-extrabold tracking-tight text-foreground transition hover:border-accent hover:bg-surface"
                >
                  Add a heading
                </button>
                <button
                  type="button"
                  onClick={() => addElement({ id: makeId(), name: "Subheading", type: "text", text: "Supporting subheading", x: 120, y: 240, width: 420, height: 60, fontSize: 32, fontWeight: 600, color: "#57534e", textAlign: "left", letterSpacing: 0, lineHeight: 1.2, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" })}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-left text-sm font-semibold text-foreground/80 transition hover:border-accent hover:bg-surface"
                >
                  Add a subheading
                </button>

                <p className="pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Styled Effects
                </p>
                <button
                  type="button"
                  onClick={() => addElement({ id: makeId(), name: "Neon Title", type: "text", text: "GLOW", x: 180, y: 180, width: 380, height: 100, fontSize: 64, fontWeight: 800, color: "#2f55ff", textAlign: "center", letterSpacing: 4, lineHeight: 1.1, effect: "neon", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" })}
                  className="w-full rounded-xl border border-border bg-[#0f172a] px-3.5 py-3 text-center text-base font-extrabold tracking-[0.18em] text-[#60a5fa] transition hover:border-accent"
                  style={{ textShadow: "0 0 10px #2f55ff, 0 0 20px #2f55ff" }}
                >
                  NEON GLOW
                </button>
                <button
                  type="button"
                  onClick={() => addElement({ id: makeId(), name: "Outline Title", type: "text", text: "OUTLINE", x: 180, y: 180, width: 440, height: 100, fontSize: 68, fontWeight: 800, color: "#141413", textAlign: "center", letterSpacing: 2, lineHeight: 1.1, effect: "outline", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" })}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-3 text-center text-base font-extrabold tracking-[0.14em] transition hover:border-accent hover:bg-surface"
                  style={{ color: "transparent", WebkitTextStroke: "1.2px #141413" }}
                >
                  OUTLINE
                </button>
                <button
                  type="button"
                  onClick={() => addElement({ id: makeId(), name: "Pill Badge", type: "text", text: "NEW RELEASE", x: 160, y: 120, width: 240, height: 56, fontSize: 22, fontWeight: 700, color: "#ffffff", textAlign: "center", letterSpacing: 2, lineHeight: 1.1, effect: "none", bgPill: "#2f55ff", opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" })}
                  className="flex w-full items-center justify-center rounded-xl border border-border bg-background py-3 transition hover:border-accent hover:bg-surface"
                >
                  <span className="rounded-full bg-accent px-3.5 py-1 text-[11px] font-bold tracking-wider text-white">
                    PILL BADGE
                  </span>
                </button>
              </div>
            )}

            {leftTab === "bg" && (
              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Solids, Gradients &amp; Patterns</p>
                <label className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-[11px]">
                  <span>Custom solid color</span>
                  <input
                    type="color"
                    value={String(page.background || "").startsWith("#") ? page.background : "#faf9f6"}
                    onChange={(e) => updateCurrentPage({ background: e.target.value, backgroundSize: "auto" })}
                    className="h-6 w-8 cursor-pointer bg-transparent"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        updateCurrentPage({
                          background: g.css,
                          backgroundSize: g.id.startsWith("pattern-") ? "24px 24px" : "auto",
                        })
                      }
                      className="overflow-hidden rounded-xl border border-border text-left hover:border-accent"
                    >
                      <div
                        className="h-12 w-full"
                        style={{
                          background: g.css,
                          backgroundSize: g.id.startsWith("pattern-") ? "16px 16px" : "auto",
                        }}
                      />
                      <p className="px-2 py-1 text-[10px] font-medium">{g.label}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === "brand" && (
              <div className="space-y-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Brand Kit Colors</p>
                <div className="flex flex-wrap gap-2">
                  {brandKit.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          updateElement(
                            selected.id,
                            selected.type === "text" ? { color: c } : { fill: c }
                          );
                        } else {
                          updateCurrentPage({ background: c });
                        }
                      }}
                      title={`Apply ${c}`}
                      className="h-8 w-8 rounded-lg border border-border shadow-xs"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                  <span>Add brand color</span>
                  <input type="color" onChange={(e) => saveBrandColor(e.target.value)} className="h-6 w-8 cursor-pointer bg-transparent" />
                </label>
                <p className="pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Brand Name Stamp</p>
                <button
                  type="button"
                  onClick={() => addElement({ id: makeId(), name: "Brand Logo", type: "text", text: brandKit.brandName, x: 48, y: 40, width: 220, height: 50, fontSize: 28, fontWeight: 700, color: brandKit.colors[0] || "#141413", textAlign: "left", letterSpacing: -0.5, lineHeight: 1.1, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" })}
                  className="w-full rounded-xl border border-border bg-background py-2 font-medium hover:border-accent"
                >
                  Insert &ldquo;{brandKit.brandName}&rdquo;
                </button>
              </div>
            )}

            {leftTab === "resize" && (
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Magic Resize</p>
                <p className="text-[11px] text-muted">
                  Proportionally scale all pages and elements into a new format.
                </p>
                {STUDIO_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => magicResize(fmt)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                      formatId === fmt.id
                        ? "border-accent bg-accent-soft/50 text-accent"
                        : "border-border bg-background hover:border-accent/40"
                    }`}
                  >
                    <span className="font-medium">{fmt.label}</span>
                    <span className="font-mono text-[10px] text-muted">{fmt.width}×{fmt.height}</span>
                  </button>
                ))}
              </div>
            )}

            {leftTab === "layers" && (
              <div className="space-y-1.5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Layers ({elements.length})
                </p>
                {[...elements].reverse().map((el) => {
                  const active = el.id === selectedId;
                  return (
                    <div
                      key={el.id}
                      onClick={() => setSelectedId(el.id)}
                      className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 ${
                        active ? "border-accent bg-accent-soft/40" : "border-border bg-background"
                      }`}
                    >
                      <input
                        type="text"
                        value={el.name || el.type}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateElement(el.id, { name: e.target.value })}
                        className="min-w-0 flex-1 bg-transparent text-[11px] font-medium outline-none"
                      />
                      <div className="flex shrink-0 items-center gap-0.5 text-[10px]">
                        <button type="button" onClick={(e) => { e.stopPropagation(); moveLayer(el.id, 1); }} title="Move up" className="rounded px-1 hover:bg-surface-muted">↑</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); moveLayer(el.id, -1); }} title="Move down" className="rounded px-1 hover:bg-surface-muted">↓</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); updateElement(el.id, { visible: el.visible === false }); }} title="Toggle visibility" className="rounded px-1 hover:bg-surface-muted">
                          {el.visible === false ? "Off" : "On"}
                        </button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); updateElement(el.id, { locked: !el.locked }); }} title="Lock/Unlock" className="rounded px-1 hover:bg-surface-muted">
                          {el.locked ? "Lock" : "Open"}
                        </button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); deleteElement(el.id); }} title="Delete" className="rounded p-0.5 text-rose-500 hover:bg-rose-50">
                          <IconTrash className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Center Stage with Dot-Grid Backdrop & Smart Snap Guides */}
        <main
          className="relative flex min-w-0 flex-1 items-center justify-center overflow-auto p-6 sm:p-10"
          style={{
            backgroundColor: "#efede7",
            backgroundImage: "radial-gradient(#d6d3cb 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerLeave={handleStagePointerUp}
          onClick={() => { setSelectedId(null); setEditingId(null); }}
        >
          <div
            className="relative shadow-2xl"
            style={{
              width: width * zoom,
              height: height * zoom,
              background: page.background || "#ffffff",
              backgroundSize: page.backgroundSize || "auto",
            }}
          >
            <div
              className="origin-top-left"
              style={{ width, height, transform: `scale(${zoom})`, position: "relative" }}
            >
              {/* Smart Snap Alignment Guides */}
              {snapGuides.x !== null && (
                <div className="pointer-events-none absolute top-0 bottom-0 z-50 w-[2px] bg-pink-500" style={{ left: snapGuides.x }} />
              )}
              {snapGuides.y !== null && (
                <div className="pointer-events-none absolute left-0 right-0 z-50 h-[2px] bg-pink-500" style={{ top: snapGuides.y }} />
              )}

              {elements
                .filter((el) => el.visible !== false)
                .map((el) => {
                  const isSel = el.id === selectedId;
                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedId(el.id);
                        if (el.locked) return;
                        dragRef.current = {
                          type: "move",
                          id: el.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          originX: el.x,
                          originY: el.y,
                          w: el.width,
                          h: el.height,
                        };
                      }}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (el.type === "text" && !el.locked) setEditingId(el.id);
                      }}
                      style={{
                        position: "absolute",
                        left: el.x,
                        top: el.y,
                        width: el.width,
                        height: el.height,
                        opacity: el.opacity ?? 1,
                        transform: `rotate(${el.rotation || 0}deg)`,
                      }}
                      className={`${el.locked ? "cursor-not-allowed" : "cursor-move"} ${
                        isSel ? "outline outline-2 outline-accent" : ""
                      }`}
                    >
                      {el.type === "shape" && (
                        <div
                          className="h-full w-full"
                          style={{
                            background: el.fill || "#ffffff",
                            border: `${el.strokeWidth || 0}px solid ${el.stroke || "transparent"}`,
                            borderRadius: el.shape === "circle" ? "9999px" : `${el.borderRadius ?? 12}px`,
                          }}
                        />
                      )}

                      {el.type === "image" && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={el.src}
                          alt={el.name || ""}
                          draggable={false}
                          className="pointer-events-none h-full w-full object-cover"
                          style={{
                            borderRadius: `${el.borderRadius ?? 0}px`,
                            filter: `brightness(${el.brightness ?? 100}%) contrast(${el.contrast ?? 100}%) saturate(${el.saturate ?? 100}%) blur(${el.blur ?? 0}px) grayscale(${el.grayscale ?? 0}%)`,
                            transform: `scaleX(${el.flipH ? -1 : 1}) scaleY(${el.flipV ? -1 : 1})`,
                          }}
                        />
                      )}

                      {el.type === "text" &&
                        (editingId === el.id ? (
                          <textarea
                            autoFocus
                            value={el.text || ""}
                            onChange={(e) => updateElement(el.id, { text: e.target.value })}
                            onBlur={() => setEditingId(null)}
                            onPointerDown={(e) => e.stopPropagation()}
                            className="h-full w-full resize-none bg-transparent p-2 outline-none"
                            style={{
                              fontSize: el.fontSize || 32,
                              fontWeight: el.fontWeight || 600,
                              color: el.color || "#141413",
                              textAlign: el.textAlign || "center",
                              letterSpacing: `${el.letterSpacing || 0}px`,
                              lineHeight: el.lineHeight || 1.2,
                            }}
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-center justify-center whitespace-pre-wrap p-2"
                            style={{
                              fontSize: el.fontSize || 32,
                              fontWeight: el.fontWeight || 600,
                              fontFamily: el.fontFamily || "system-ui, sans-serif",
                              color: el.color || "#141413",
                              textAlign: el.textAlign || "center",
                              letterSpacing: `${el.letterSpacing || 0}px`,
                              lineHeight: el.lineHeight || 1.2,
                              backgroundColor: el.bgPill || "transparent",
                              borderRadius: el.bgPill && el.bgPill !== "transparent" ? 16 : 0,
                              ...getTextEffectStyle(el),
                            }}
                          >
                            {el.text}
                          </div>
                        ))}

                      {isSel && !el.locked && (
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            dragRef.current = {
                              type: "resize",
                              id: el.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              originW: el.width,
                              originH: el.height,
                            };
                          }}
                          className="absolute -bottom-2.5 -right-2.5 h-5 w-5 cursor-nwse-resize rounded-sm border-2 border-accent bg-white"
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </main>

        {/* Right Context Inspector */}
        {selected && (
          <aside className="w-64 shrink-0 overflow-y-auto border-l border-border bg-surface p-3.5 text-xs">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-semibold capitalize">{selected.name || selected.type}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => duplicateElement(selected)} className="rounded border border-border px-2 py-0.5 text-[10px] hover:bg-surface-muted">Copy</button>
                <button type="button" onClick={() => deleteElement(selected.id)} className="rounded border border-rose-200 px-2 py-0.5 text-[10px] text-rose-600 hover:bg-rose-50">Del</button>
              </div>
            </div>

            <div className="space-y-3">
              {selected.type === "text" && (
                <>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-muted">Text Effect</span>
                    <select value={selected.effect || "none"} onChange={(e) => updateElement(selected.id, { effect: e.target.value })} className="w-full rounded-lg border border-border bg-background px-2 py-1.5">
                      <option value="none">None</option>
                      <option value="shadow">Drop Shadow</option>
                      <option value="outline">Outline / Hollow</option>
                      <option value="neon">Neon Glow</option>
                    </select>
                  </label>
                  <label className="flex items-center justify-between">
                    <span className="text-[10px] text-muted">Color</span>
                    <input type="color" value={selected.color || "#141413"} onChange={(e) => updateElement(selected.id, { color: e.target.value })} />
                  </label>
                  <label className="flex items-center justify-between">
                    <span className="text-[10px] text-muted">Pill Highlight</span>
                    <input type="color" value={selected.bgPill && selected.bgPill !== "transparent" ? selected.bgPill : "#2f55ff"} onChange={(e) => updateElement(selected.id, { bgPill: e.target.value })} />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-muted">Font Size ({selected.fontSize || 32}px)</span>
                    <input type="range" min={12} max={140} value={selected.fontSize || 32} onChange={(e) => updateElement(selected.id, { fontSize: Number(e.target.value) })} className="w-full accent-accent" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-muted">Letter Spacing ({selected.letterSpacing || 0}px)</span>
                    <input type="range" min={-4} max={16} value={selected.letterSpacing || 0} onChange={(e) => updateElement(selected.id, { letterSpacing: Number(e.target.value) })} className="w-full accent-accent" />
                  </label>
                </>
              )}

              {selected.type === "shape" && (
                <>
                  <label className="flex items-center justify-between">
                    <span className="text-[10px] text-muted">Fill</span>
                    <input type="color" value={String(selected.fill || "").startsWith("#") ? selected.fill : "#2f55ff"} onChange={(e) => updateElement(selected.id, { fill: e.target.value })} />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-muted">Corner Radius ({selected.borderRadius ?? 12}px)</span>
                    <input type="range" min={0} max={200} value={selected.borderRadius ?? 12} onChange={(e) => updateElement(selected.id, { borderRadius: Number(e.target.value) })} className="w-full accent-accent" />
                  </label>
                </>
              )}

              {selected.type === "image" && (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Image Adjustments</p>
                  {[
                    { key: "brightness", label: "Brightness", min: 40, max: 180, def: 100 },
                    { key: "contrast", label: "Contrast", min: 40, max: 180, def: 100 },
                    { key: "saturate", label: "Saturation", min: 0, max: 200, def: 100 },
                    { key: "blur", label: "Blur (px)", min: 0, max: 20, def: 0 },
                    { key: "grayscale", label: "Grayscale %", min: 0, max: 100, def: 0 },
                    { key: "borderRadius", label: "Mask Radius", min: 0, max: 300, def: 12 },
                  ].map((s) => (
                    <label key={s.key} className="block space-y-1">
                      <span className="text-[10px] text-muted">{s.label} ({selected[s.key] ?? s.def})</span>
                      <input type="range" min={s.min} max={s.max} value={selected[s.key] ?? s.def} onChange={(e) => updateElement(selected.id, { [s.key]: Number(e.target.value) })} className="w-full accent-accent" />
                    </label>
                  ))}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => updateElement(selected.id, { flipH: !selected.flipH })} className="rounded-lg border border-border py-1 hover:bg-surface-muted">Flip H</button>
                    <button type="button" onClick={() => updateElement(selected.id, { flipV: !selected.flipV })} className="rounded-lg border border-border py-1 hover:bg-surface-muted">Flip V</button>
                  </div>
                </>
              )}

              <label className="block space-y-1 border-t border-border pt-2.5">
                <span className="text-[10px] text-muted">Quick Align</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateElement(selected.id, {
                        x: Math.round((width - selected.width) / 2),
                      })
                    }
                    className="rounded-lg border border-border py-1 text-[11px] hover:bg-surface-muted"
                  >
                    Center H
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateElement(selected.id, {
                        y: Math.round((height - selected.height) / 2),
                      })
                    }
                    className="rounded-lg border border-border py-1 text-[11px] hover:bg-surface-muted"
                  >
                    Center V
                  </button>
                </div>
              </label>

              <label className="block space-y-1 border-t border-border pt-2.5">
                <span className="text-[10px] text-muted">Opacity ({Math.round((selected.opacity ?? 1) * 100)}%)</span>
                <input type="range" min={10} max={100} value={Math.round((selected.opacity ?? 1) * 100)} onChange={(e) => updateElement(selected.id, { opacity: Number(e.target.value) / 100 })} className="w-full accent-accent" />
              </label>

              <label className="block space-y-1">
                <span className="text-[10px] text-muted">Rotation ({selected.rotation || 0}°)</span>
                <input type="range" min={-180} max={180} value={selected.rotation || 0} onChange={(e) => updateElement(selected.id, { rotation: Number(e.target.value) })} className="w-full accent-accent" />
              </label>

              <label className="block space-y-1">
                <span className="text-[10px] text-muted">Entrance Animation</span>
                <select value={selected.animation || "none"} onChange={(e) => updateElement(selected.id, { animation: e.target.value })} className="w-full rounded-lg border border-border bg-background px-2 py-1.5">
                  <option value="none">None</option>
                  <option value="fade">Fade</option>
                  <option value="rise">Rise</option>
                  <option value="pop">Pop</option>
                  <option value="pan">Pan</option>
                </select>
              </label>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Multi-Page Slide Strip */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-4 py-2 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {pages.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setPageIndex(idx); setSelectedId(null); }}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                idx === pageIndex
                  ? "border-accent bg-accent-soft/60 text-accent"
                  : "border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              {p.name || `Page ${idx + 1}`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const newPage = {
                id: makeId("pg"),
                name: `Page ${pages.length + 1}`,
                background: page.background || "#faf9f6",
                transition: "fade",
                speakerNotes: "",
                elements: [],
              };
              commitPages([...pages, newPage]);
              setPageIndex(pages.length);
            }}
            className="shrink-0 rounded-lg border border-dashed border-border px-2.5 py-1 text-[11px] font-medium text-muted hover:text-foreground"
          >
            + Page
          </button>
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className="shrink-0 rounded-lg border border-border px-2.5 py-1 text-[11px] hover:bg-surface-muted"
          >
            Speaker notes
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-muted">{Math.round(zoom * 100)}%</span>
          <input
            type="range"
            min={20}
            max={120}
            value={Math.round(zoom * 100)}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
            className="w-24 accent-accent"
          />
        </div>
      </footer>

      {notesOpen && (
        <div className="border-t border-border bg-surface px-4 py-2">
          <textarea
            value={page.speakerNotes || ""}
            onChange={(e) => updateCurrentPage({ speakerNotes: e.target.value })}
            placeholder="Write speaker notes for this slide (shown inside Presenter View)..."
            rows={2}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
          />
        </div>
      )}

      <StudioPresenterOverlay
        open={presentOpen}
        onClose={() => setPresentOpen(false)}
        pages={pages}
        width={width}
        height={height}
        initialIndex={pageIndex}
      />
    </div>
  );
}
