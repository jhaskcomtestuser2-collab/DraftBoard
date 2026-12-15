"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { CANVAS_TEMPLATES } from "../lib/templates";
import LiveCursors from "./LiveCursors";
import { geometryChanges, mergeGeometry } from "../lib/realtimeUpdates";
import { useRealtimeRoom } from "../lib/useRealtimeRoom";
import CanvasElementsSidebar from "./CanvasElementsSidebar";
import CollabPanel from "./CollabPanel";
import { BrandMark, IconCanvas, IconDoc, IconCheck, IconTrash } from "./Icons";
import CanvasEmbedModal from "./CanvasEmbedModal";
import ShareModal from "./ShareModal";

import { Glyph, Menu, TemplateTile, ToolDock } from "./CanvasWorkspace";

import { CanvasIcon, CardIcon, cardContent, exportCardIcon } from "./CanvasIcon";

// Legacy storage keys keep votes from earlier boards visible.
const STICKY_REACTIONS = [
  { icon: "thumbs-up", label: "Like", legacy: 0x1f44d },
  { icon: "heart", label: "Love", legacy: 0x2764 },
  { icon: "flame", label: "Popular", legacy: 0x1f525 },
  { icon: "lightbulb", label: "Idea", legacy: 0x1f4a1 },
  { icon: "circle-check", label: "Agree", legacy: 0x2705 },
];

const TOOLS = [
  { id: "select", label: "Select", hint: "V" },
  { id: "hand", label: "Pan", hint: "H" },
  { id: "rect", label: "Rectangle", hint: "R" },
  { id: "circle", label: "Circle", hint: "O" },
  { id: "diamond", label: "Diamond", hint: "D" },
  { id: "triangle", label: "Triangle", hint: "T" },
  { id: "frame", label: "Frame", hint: "F" },
  { id: "sticky", label: "Sticky note", hint: "S" },
  { id: "text", label: "Text", hint: "X" },
  { id: "pen", label: "Pen", hint: "P" },
  { id: "eraser", label: "Eraser", hint: "E" },
  { id: "line", label: "Line", hint: "L" },
  { id: "arrow", label: "Arrow", hint: "A" },
  { id: "laser", label: "Laser", hint: "K" },
];

const SWATCHES = [
  "#fef3c7",
  "#dbeafe",
  "#d1fae5",
  "#ffe4e6",
  "#ffffff",
  "#141413",
  "#2f55ff",
  "#f59e0b",
  "#10b981",
  "#e11d48",
];

function makeId(prefix = "obj") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function getBounds(objects) {
  if (!objects.length) return { minX: 0, minY: 0, maxX: 800, maxY: 500 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const o of objects) {
    if (o.type === "path" && Array.isArray(o.points) && o.points.length) {
      for (const p of o.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    } else {
      minX = Math.min(minX, o.x);
      minY = Math.min(minY, o.y);
      maxX = Math.max(maxX, o.x + (o.width || 120));
      maxY = Math.max(maxY, o.y + (o.height || 80));
    }
  }
  return { minX, minY, maxX, maxY };
}

function pointsToPath(points) {
  if (!points || points.length < 2) return "";
  return points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

function normalizeLoadedContent(content) {
  if (!content || typeof content !== "object") return { objects: [], edges: [] };
  if (Array.isArray(content.objects)) {
    return {
      objects: content.objects,
      edges: Array.isArray(content.edges) ? content.edges : [],
    };
  }
  // Convert legacy { notes, edges } format gracefully
  if (Array.isArray(content.notes)) {
    const toneFill = {
      amber: "#fef3c7",
      blue: "#dbeafe",
      emerald: "#d1fae5",
      rose: "#ffe4e6",
      white: "#ffffff",
    };
    return {
      objects: content.notes.map((n) => ({
        id: n.id || makeId("sticky"),
        type: n.kind === "card" ? "rect" : "sticky",
        x: n.x ?? 100,
        y: n.y ?? 100,
        width: 200,
        height: 120,
        rotation: 0,
        fill: toneFill[n.tone] || "#fef3c7",
        stroke: "#cbd5e1",
        strokeWidth: 1.5,
        opacity: 1,
        text: [n.title, n.text].filter(Boolean).join("\n"),
      })),
      edges: Array.isArray(content.edges) ? content.edges : [],
    };
  }
  return { objects: [], edges: [] };
}

export default function InfiniteCanvasEditor({
  canvasId,
  ref,
  split,
  active = true,
  onSplit,
  onWrite,
  onSaveStatus,
}) {
  const router = useRouter();
  const { user } = useUser();
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const imageInputRef = useRef(null);
  const saveTimerRef = useRef(null);
  const hydratedRef = useRef(false);

  const [title, setTitle] = useState("Untitled Canvas");
  const [objects, setObjects] = useState([]);
  const [edges, setEdges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved");

  // History stacks
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  // Viewport & UI state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState("select");
  const [gridMode, setGridMode] = useState("dots"); // dots | plain
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);
  const [marquee, setMarquee] = useState(null);
  const [activePath, setActivePath] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [elementsOpen, setElementsOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showStarters, setShowStarters] = useState(true);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const chooseTool = useCallback((id) => {
    setTool(id);
    setConnectFrom(null);
    setEditingId(null);
    setSelectedIds([]);
    setPropertiesOpen(false);
    setShowStarters(false);
  }, []);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [connectorStyle, setConnectorStyle] = useState("curved"); // straight | curved | elbow
  const [presentingIndex, setPresentingIndex] = useState(null);
  const [sendingToDoc, setSendingToDoc] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [laserPoints, setLaserPoints] = useState([]);
  const lastLaserSentRef = useRef(0);

  // Default styles for newly created objects
  const [defaults, setDefaults] = useState({
    fill: "#fef3c7",
    stroke: "#141413",
    strokeWidth: 2,
    opacity: 1,
  });

  const dragRef = useRef(null);
  const latestBoard = useRef(null);
  useEffect(() => {
    latestBoard.current = { objects, edges };
  }, [objects, edges]);
  const titleRef = useRef(title);
  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const fitToScreen = useCallback((items, maxZoom = 2) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || !items.length) {
      setPan({ x: 0, y: 0 });
      setZoom(1);
      return;
    }
    const b = getBounds(items);
    const pad = 48;
    const bw = Math.max(200, b.maxX - b.minX + pad * 2);
    const bh = Math.max(150, b.maxY - b.minY + pad * 2);
    const nextZoom = Math.max(0.25, Math.min(maxZoom, Math.min(rect.width / bw, (rect.height - 100) / bh)));
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - ((b.minX + b.maxX) / 2) * nextZoom),
      y: Math.round((rect.height - 76) / 2 - ((b.minY + b.maxY) / 2) * nextZoom),
    });
  }, []);

  const persist = useCallback(
    async (nextTitle, nextObjects, nextEdges) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/files/${canvasId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: nextTitle.trim() || "Untitled Canvas",
            content: { objects: nextObjects, edges: nextEdges },
          }),
        });
        if (!res.ok) throw new Error("Save failed");
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [canvasId],
  );

  const scheduleSave = useCallback(
    (nextTitle, nextObjects, nextEdges) => {
      if (!hydratedRef.current) return;
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const board = latestBoard.current;
        persist(titleRef.current ?? nextTitle, board?.objects ?? nextObjects, board?.edges ?? nextEdges);
      }, 650);
    },
    [persist],
  );

  const handleRemoteEvent = useCallback((msg) => {
    if (msg.type === "canvas_transform" && Array.isArray(msg.changes)) {
      const drag = dragRef.current;
      setObjects(prev => mergeGeometry(prev, msg.changes, drag));
    } else if (msg.type === "canvas_update" && Array.isArray(msg.objects)) {
      setObjects(msg.objects);
      if (Array.isArray(msg.edges)) setEdges(msg.edges);
    } else if (msg.type === "canvas_title" && typeof msg.title === "string") {
      setTitle(msg.title);
    } else if (msg.type === "laser_point" && typeof msg.x === "number" && typeof msg.y === "number") {
      const now = Date.now();
      setLaserPoints((prev) => [
        ...prev.filter((p) => now - p.ts < 700),
        { x: msg.x, y: msg.y, ts: now, color: msg.color || "#ef4444" },
      ]);
    }
  }, []);

  // Auto-fade laser trail points
  useEffect(() => {
    if (laserPoints.length === 0) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setLaserPoints((prev) => {
        const next = prev.filter((p) => now - p.ts < 700);
        return next.length === prev.length ? prev : next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [laserPoints.length]);

  const { cursorStore, sendCursor, sendCursorLeave, sendEvent } = useRealtimeRoom(
    canvasId,
    user?.firstName || "Member",
    handleRemoteEvent,
  );

  const pushLaserPoint = useCallback(
    (x, y) => {
      const now = Date.now();
      setLaserPoints((prev) => [
        ...prev.filter((p) => now - p.ts < 700),
        { x, y, ts: now, color: "#ef4444" },
      ]);
      if (now - lastLaserSentRef.current >= 24) {
        lastLaserSentRef.current = now;
        sendEvent({
          type: "laser_point",
          x: Math.round(x),
          y: Math.round(y),
          color: "#ef4444",
        });
      }
    },
    [sendEvent],
  );

  const sendTransform = useCallback((items, drag, final = false) => {
    const now = performance.now();
    if (!final && now - (drag.lastSent ?? -Infinity) < 24) return;
    drag.lastSent = now;
    const changes = geometryChanges(items, drag);
    if (changes.length) {
      sendEvent({type:"canvas_transform",target:drag.type+":"+JSON.stringify(changes.map(c=>c.id)),changes});
    }
  }, [sendEvent]);

  const lastLiveBroadcastRef = useRef(0);
  const broadcastCanvasLive = useCallback(
    (nextObjects, nextEdges, force = false) => {
      const now = Date.now();
      if (!force && now - lastLiveBroadcastRef.current < 45) return;
      lastLiveBroadcastRef.current = now;
      sendEvent({ type: "canvas_update", objects: nextObjects, edges: nextEdges });
    },
    [sendEvent],
  );

  const commit = useCallback(
    (nextObjects, nextEdges, skipHistory = false) => {
      if (!skipHistory) {
        setPast((prev) => [...prev.slice(-39), { objects, edges }]);
        setFuture([]);
      }
      setObjects(nextObjects);
      setEdges(nextEdges);
      scheduleSave(titleRef.current, nextObjects, nextEdges);
      sendEvent({ type: "canvas_update", objects: nextObjects, edges: nextEdges });
    },
    [edges, objects, scheduleSave, sendEvent],
  );

  // Load from MongoDB
  useEffect(() => {
    let active = true;
    fetch(`/api/files/${canvasId}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Canvas not found");
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const file = data.file;
        if (file.type !== "canvas") throw new Error("This file is not a canvas.");
        setTitle(file.title || "Untitled Canvas");
        const normalized = normalizeLoadedContent(file.content);
        setObjects(normalized.objects);
        setEdges(normalized.edges);
        fitToScreen(normalized.objects, 1);
        hydratedRef.current = true;
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load canvas");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [canvasId, fitToScreen]);

  const undo = useCallback(() => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [{ objects, edges }, ...f.slice(0, 39)]);
    chooseTool("select");
    setObjects(prev.objects);
    setEdges(prev.edges);
    scheduleSave(titleRef.current, prev.objects, prev.edges);
    broadcastCanvasLive(prev.objects, prev.edges, true);
  }, [broadcastCanvasLive, chooseTool, edges, objects, past, scheduleSave]);

  const redo = useCallback(() => {
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-39), { objects, edges }]);
    chooseTool("select");
    setObjects(next.objects);
    setEdges(next.edges);
    scheduleSave(titleRef.current, next.objects, next.edges);
    broadcastCanvasLive(next.objects, next.edges, true);
  }, [broadcastCanvasLive, chooseTool, edges, future, objects, scheduleSave]);

  const deleteSelected = useCallback(() => {
    if (!selectedIds.length) return;
    const idSet = new Set(selectedIds);
    const nextObjects = objects.filter((o) => !idSet.has(o.id));
    const nextEdges = edges.filter((e) => !idSet.has(e.from) && !idSet.has(e.to));
    setSelectedIds([]);
    commit(nextObjects, nextEdges);
  }, [commit, edges, objects, selectedIds]);

  const duplicateSelected = useCallback(() => {
    if (!selectedIds.length) return;
    const idSet = new Set(selectedIds);
    const copies = objects
      .filter((o) => idSet.has(o.id))
      .map((o) => ({
        ...o,
        id: makeId(o.type || "obj"),
        x: (o.x || 0) + 28,
        y: (o.y || 0) + 28,
        locked: false,
      }));
    if (!copies.length) return;
    setSelectedIds(copies.map((c) => c.id));
    commit([...objects, ...copies], edges);
  }, [commit, edges, objects, selectedIds]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!active || !hydratedRef.current || e.target?.isContentEditable) return;
      const tag = document.activeElement?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (templatesOpen || shareOpen || embedOpen || collabOpen) {
        if (e.key === "Escape") setTemplatesOpen(false);
        return;
      }
      if (e.key === "Escape") {
        chooseTool("select");
        setPresentingIndex(null);
        setElementsOpen(false);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        persist(titleRef.current, objects, edges);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        if (inInput) return;
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        if (inInput) return;
        e.preventDefault();
        setSelectedIds(objects.map((o) => o.id));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (inInput) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && !inInput && !editingId) {
        deleteSelected();
        return;
      }
      if (!inInput && !editingId && !e.metaKey && !e.ctrlKey) {
        const mapped = TOOLS.find((t) => t.hint === e.key.toUpperCase());
        if (mapped) chooseTool(mapped.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    active,
    chooseTool,
    templatesOpen,
    shareOpen,
    embedOpen,
    collabOpen,
    deleteSelected,
    duplicateSelected,
    edges,
    editingId,
    objects,
    persist,
    redo,
    undo,
  ]);

  const eraseAtPoint = (pt) => {
    const hitRadius = Math.max(14, 18 / zoom);
    const hitIds = [];

    for (const o of objects) {
      if (o.locked) continue;
      if (o.type === "path" && Array.isArray(o.points)) {
        const hit = o.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= hitRadius);
        if (hit) hitIds.push(o.id);
      } else {
        const w = o.width || 120;
        const h = o.height || 80;
        if (pt.x >= o.x - 6 && pt.x <= o.x + w + 6 && pt.y >= o.y - 6 && pt.y <= o.y + h + 6) {
          hitIds.push(o.id);
        }
      }
    }

    if (hitIds.length > 0) {
      const idSet = new Set(hitIds);
      const nextObjects = objects.filter((o) => !idSet.has(o.id));
      const nextEdges = edges.filter((ed) => !idSet.has(ed.from) && !idSet.has(ed.to));
      setPast((prev) => [...prev.slice(-39), { objects, edges }]);
      setFuture([]);
      setObjects(nextObjects);
      setEdges(nextEdges);
      broadcastCanvasLive(nextObjects, nextEdges, true);
    }
    return hitIds;
  };

  const screenToWorld = (clientX, clientY) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const expandWithGroups = (ids) => {
    const groupIds = new Set();
    for (const o of objects) {
      if (ids.includes(o.id) && o.groupId) groupIds.add(o.groupId);
    }
    if (!groupIds.size) return ids;
    return objects
      .filter((o) => ids.includes(o.id) || (o.groupId && groupIds.has(o.groupId)))
      .map((o) => o.id);
  };

  const handleStagePointerDown = (e) => {
    if (e.button === 2) return;
    setShowStarters(false);
    setPropertiesOpen(false);
    if (tool === "laser") return;
    if (e.button === 1 || tool === "hand") {
      dragRef.current = {
        type: "pan",
        startX: e.clientX,
        startY: e.clientY,
        originX: pan.x,
        originY: pan.y,
      };
      return;
    }

    const pt = screenToWorld(e.clientX, e.clientY);

    if (tool === "pen") {
      const pathObj = {
        id: makeId("path"),
        type: "path",
        x: 0,
        y: 0,
        points: [pt],
        fill: "none",
        stroke: defaults.stroke,
        strokeWidth: defaults.strokeWidth,
        opacity: defaults.opacity,
      };
      setActivePath(pathObj);
      dragRef.current = { type: "pen", path: pathObj };
      return;
    }

    if (tool === "eraser") {
      const removedIds = eraseAtPoint(pt);
      dragRef.current = { type: "eraser", erased: removedIds.length > 0 };
      return;
    }

    if (["rect", "circle", "diamond", "triangle", "frame", "sticky", "text"].includes(tool)) {
      const w = tool === "frame" ? 360 : tool === "text" ? 190 : tool === "sticky" ? 190 : 150;
      const h = tool === "frame" ? 260 : tool === "text" ? 56 : tool === "sticky" ? 130 : 100;
      const fill =
        tool === "frame"
          ? "rgba(255,255,255,0.65)"
          : tool === "sticky"
            ? "#fef3c7"
            : tool === "text"
              ? "transparent"
              : defaults.fill;
      const newObj = {
        id: makeId(tool),
        type: tool,
        x: Math.round(pt.x - w / 2),
        y: Math.round(pt.y - h / 2),
        width: w,
        height: h,
        rotation: 0,
        fill,
        stroke: tool === "text" ? "transparent" : tool === "frame" ? "#94a3b8" : defaults.stroke,
        strokeWidth: tool === "text" ? 0 : tool === "frame" ? 1.5 : defaults.strokeWidth,
        opacity: defaults.opacity,
        text:
          tool === "frame"
            ? `Frame ${objects.filter((o) => o.type === "frame").length + 1}`
            : tool === "sticky"
              ? "Sticky note"
              : tool === "text"
                ? "Type text here"
                : "",
      };
      setSelectedIds([newObj.id]);
      setTool("select");
      commit([...objects, newObj], edges);
      if (tool === "text" || tool === "sticky") {
        // Keep the browser from moving focus off the newly mounted textarea.
        e.preventDefault();
        setEditingId(newObj.id);
      }
      return;
    }

    // Freehand arrow / line drawing on empty canvas
    if (tool === "arrow" || tool === "line") {
      setEditingId(null);
      setConnectFrom(null);
      dragRef.current = {
        type: "draw_line",
        kind: tool,
        start: pt,
        end: pt,
      };
      setActivePath({
        id: "__preview_line__",
        kind: tool,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        stroke: defaults.stroke,
        strokeWidth: defaults.strokeWidth,
      });
      return;
    }

    // Background click in select mode -> start marquee
    setEditingId(null);
    setConnectFrom(null);
    setSelectedIds([]);
    dragRef.current = { type: "marquee", start: pt };
    setMarquee({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handleObjectPointerDown = (e, obj) => {
    if (tool === "hand" || tool === "pen" || e.button === 1) return;
    setPropertiesOpen(false);
    e.stopPropagation();

    if (tool === "eraser") {
      const nextObjects = objects.filter((o) => o.id !== obj.id);
      const nextEdges = edges.filter((ed) => ed.from !== obj.id && ed.to !== obj.id);
      commit(nextObjects, nextEdges);
      return;
    }

    if (tool === "line" || tool === "arrow") {
      if (!connectFrom) {
        setConnectFrom(obj.id);
        setSelectedIds([obj.id]);
      } else if (connectFrom !== obj.id) {
        const edge = {
          id: makeId("edge"),
          from: connectFrom,
          to: obj.id,
          kind: tool,
          style: connectorStyle,
          label: "",
          stroke: defaults.stroke,
          strokeWidth: defaults.strokeWidth,
        };
        commit(objects, [...edges, edge]);
        setConnectFrom(null);
        setTool("select");
      }
      return;
    }

    if (tool !== "select") return;

    const baseIds = e.shiftKey
      ? selectedIds.includes(obj.id)
        ? selectedIds.filter((id) => id !== obj.id)
        : [...selectedIds, obj.id]
      : selectedIds.includes(obj.id)
        ? selectedIds
        : [obj.id];

    const finalIds = expandWithGroups(baseIds);
    setSelectedIds(finalIds);

    const origins = {};
    for (const o of objects) {
      if (finalIds.includes(o.id) && !o.locked) {
        origins[o.id] = { x: o.x, y: o.y };
      }
    }

    dragRef.current = {
      type: "move",
      startX: e.clientX,
      startY: e.clientY,
      origins,
      moved: false,
    };
  };

  const handleResizeDown = (e, obj) => {
    e.stopPropagation();
    dragRef.current = {
      type: "resize",
      id: obj.id,
      startX: e.clientX,
      startY: e.clientY,
      originW: obj.width || 120,
      originH: obj.height || 80,
    };
  };

  const handleRotateDown = (e, obj) => {
    e.stopPropagation();
    const cx = obj.x + (obj.width || 120) / 2;
    const cy = obj.y + (obj.height || 80) / 2;
    dragRef.current = { type: "rotate", id: obj.id, cx, cy };
  };

  const handleStagePointerMove = (e) => {
    const worldPt = screenToWorld(e.clientX, e.clientY);
    sendCursor(worldPt.x, worldPt.y);

    if (tool === "laser") {
      pushLaserPoint(worldPt.x, worldPt.y);
      return;
    }

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.type === "draw_line") {
      const pt = screenToWorld(e.clientX, e.clientY);
      drag.end = pt;
      setActivePath({
        id: "__preview_line__",
        kind: drag.kind,
        x1: drag.start.x,
        y1: drag.start.y,
        x2: pt.x,
        y2: pt.y,
        stroke: defaults.stroke,
        strokeWidth: defaults.strokeWidth,
      });
      return;
    }

    if (drag.type === "pan") {
      setPan({
        x: drag.originX + (e.clientX - drag.startX),
        y: drag.originY + (e.clientY - drag.startY),
      });
      return;
    }

    if (drag.type === "pen") {
      const pt = screenToWorld(e.clientX, e.clientY);
      drag.path = { ...drag.path, points: [...drag.path.points, pt] };
      setActivePath(drag.path);
      broadcastCanvasLive([...objects, drag.path], edges);
      return;
    }

    if (drag.type === "eraser") {
      const pt = screenToWorld(e.clientX, e.clientY);
      const removedIds = eraseAtPoint(pt);
      if (removedIds.length > 0) drag.erased = true;
      return;
    }

    if (drag.type === "marquee") {
      const pt = screenToWorld(e.clientX, e.clientY);
      setMarquee({
        x: Math.min(drag.start.x, pt.x),
        y: Math.min(drag.start.y, pt.y),
        w: Math.abs(pt.x - drag.start.x),
        h: Math.abs(pt.y - drag.start.y),
      });
      return;
    }

    if (drag.type === "move") {
      const dx = (e.clientX - drag.startX) / zoom;
      const dy = (e.clientY - drag.startY) / zoom;
      drag.moved = true;
      const snap = (v) => (snapToGrid ? Math.round(v / 16) * 16 : Math.round(v));
      const nextObjects = objects.map((o) => {
        const orig = drag.origins[o.id];
        if (!orig) return o;
        return { ...o, x: snap(orig.x + dx), y: snap(orig.y + dy) };
      });
      drag.latest = nextObjects;
      setObjects(nextObjects);
      sendTransform(nextObjects, drag);
      return;
    }

    if (drag.type === "resize") {
      const dx = (e.clientX - drag.startX) / zoom;
      const dy = (e.clientY - drag.startY) / zoom;
      const nextObjects = objects.map((o) =>
        o.id === drag.id
          ? {
              ...o,
              width: Math.max(40, Math.round(drag.originW + dx)),
              height: Math.max(32, Math.round(drag.originH + dy)),
            }
          : o,
      );
      drag.latest = nextObjects;
      setObjects(nextObjects);
      sendTransform(nextObjects, drag);
      return;
    }

    if (drag.type === "rotate") {
      const pt = screenToWorld(e.clientX, e.clientY);
      const angle = (Math.atan2(pt.y - drag.cy, pt.x - drag.cx) * 180) / Math.PI + 90;
      const nextObjects = objects.map((o) =>
        o.id === drag.id ? { ...o, rotation: Math.round(angle) } : o,
      );
      drag.latest = nextObjects;
      setObjects(nextObjects);
      sendTransform(nextObjects, drag);
    }
  };

  const handleStagePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;

    if (drag.type === "draw_line") {
      setActivePath(null);
      const dx = drag.end.x - drag.start.x;
      const dy = drag.end.y - drag.start.y;
      if (Math.hypot(dx, dy) > 8) {
        const minX = Math.min(drag.start.x, drag.end.x);
        const minY = Math.min(drag.start.y, drag.end.y);
        const w = Math.max(24, Math.abs(dx));
        const h = Math.max(24, Math.abs(dy));
        const newLine = {
          id: makeId(drag.kind),
          type: drag.kind,
          x: Math.round(minX),
          y: Math.round(minY),
          width: Math.round(w),
          height: Math.round(h),
          x1: Math.round(drag.start.x - minX),
          y1: Math.round(drag.start.y - minY),
          x2: Math.round(drag.end.x - minX),
          y2: Math.round(drag.end.y - minY),
          rotation: 0,
          fill: "transparent",
          stroke: defaults.stroke,
          strokeWidth: defaults.strokeWidth || 2,
          opacity: defaults.opacity ?? 1,
        };
        setSelectedIds([newLine.id]);
        commit([...objects, newLine], edges);
      }
      return;
    }

    if (drag.type === "pen" && drag.path.points.length > 1) {
      setActivePath(null);
      commit([...objects, drag.path], edges);
      return;
    }

    if (drag.type === "marquee" && marquee) {
      const hit = objects
        .filter((o) => {
          if (o.type === "path") return false;
          const ox = o.x;
          const oy = o.y;
          const ow = o.width || 120;
          const oh = o.height || 80;
          return (
            ox + ow >= marquee.x &&
            ox <= marquee.x + marquee.w &&
            oy + oh >= marquee.y &&
            oy <= marquee.y + marquee.h
          );
        })
        .map((o) => o.id);
      setSelectedIds(hit);
      setMarquee(null);
      return;
    }

    if (drag.type === "eraser" && drag.erased) {
      scheduleSave(titleRef.current, objects, edges);
      broadcastCanvasLive(objects, edges, true);
      return;
    }

    if ((drag.type === "move" && drag.moved) || drag.type === "resize" || drag.type === "rotate") {
      const final = drag.latest ?? objects;
      scheduleSave(titleRef.current, final, edges);
      sendTransform(final, drag, true);
    }
  };

  // Native non-passive wheel listener for smooth cursor-centered zoom & pan
  // Keep the same world point centered as the split divider moves.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let width = stage.clientWidth;
    let height = stage.clientHeight;
    const observer = new ResizeObserver(() => {
      const dx = (stage.clientWidth - width) / 2;
      const dy = (stage.clientHeight - height) / 2;
      width = stage.clientWidth;
      height = stage.clientHeight;
      if ((dx || dy) && hydratedRef.current) {
        setPan(p => ({ x: p.x + dx, y: p.y + dy }));
      }
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const zoomAt = useCallback(
    (value, x, y) => {
      const next = Math.max(0.25, Math.min(3, Number(value.toFixed(2))));
      const cx = x ?? stageRef.current.clientWidth / 2;
      const cy = y ?? stageRef.current.clientHeight / 2;
      setPan({ x: cx - ((cx - pan.x) * next) / zoom, y: cy - ((cy - pan.y) * next) / zoom });
      setZoom(next);
    },
    [pan, zoom],
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e) => {
      if (e.target.closest("aside, .cw-panel, textarea")) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.1 : 0.9;

        zoomAt(zoom * factor, cursorX, cursorY);
      } else {
        setPan((prevPan) => ({
          x: prevPan.x - e.deltaX,
          y: prevPan.y - e.deltaY,
        }));
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoom, zoomAt]);

  const updateSelectedProp = (key, value) => {
    setDefaults((d) => ({ ...d, [key]: value }));
    if (!selectedIds.length) return;
    const idSet = new Set(selectedIds);
    const nextObjects = objects.map((o) => (idSet.has(o.id) ? { ...o, [key]: value } : o));
    commit(nextObjects, edges);
  };

  const bringForward = () => {
    if (selectedIds.length !== 1) return;
    const idx = objects.findIndex((o) => o.id === selectedIds[0]);
    if (idx < 0 || idx === objects.length - 1) return;
    const copy = [...objects];
    [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
    commit(copy, edges);
  };

  const sendBackward = () => {
    if (selectedIds.length !== 1) return;
    const idx = objects.findIndex((o) => o.id === selectedIds[0]);
    if (idx <= 0) return;
    const copy = [...objects];
    [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
    commit(copy, edges);
  };

  const bringToFront = () => {
    if (selectedIds.length !== 1) return;
    const idx = objects.findIndex((o) => o.id === selectedIds[0]);
    if (idx < 0 || idx === objects.length - 1) return;
    const item = objects[idx];
    commit([...objects.filter((o) => o.id !== item.id), item], edges);
  };

  const sendToBack = () => {
    if (selectedIds.length !== 1) return;
    const idx = objects.findIndex((o) => o.id === selectedIds[0]);
    if (idx <= 0) return;
    const item = objects[idx];
    commit([item, ...objects.filter((o) => o.id !== item.id)], edges);
  };

  const toggleLockSelected = () => {
    if (!selectedIds.length) return;
    const idSet = new Set(selectedIds);
    commit(
      objects.map((o) => (idSet.has(o.id) ? { ...o, locked: !o.locked } : o)),
      edges,
    );
  };

  const sendToDoc = async () => {
    setSendingToDoc(true);
    try {
      const res = await fetch("/api/files/send-to-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ canvasId, title, objects }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/document/${data.documentId}`);
      }
    } finally {
      setSendingToDoc(false);
    }
  };

  const addElementFromSidebar = (el) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const w = el.width || 140;
    const h = el.height || 90;
    const cx = rect ? (rect.width / 2 - pan.x) / zoom - w / 2 : 200;
    const cy = rect ? (rect.height / 2 - pan.y) / zoom - h / 2 : 160;
    const jitter = (objects.length % 6) * 18;
    const newObj = {
      id: makeId(el.nodeType || "el"),
      type: el.nodeType || "rect",
      x: Math.round(cx + jitter),
      y: Math.round(cy + jitter),
      width: w,
      height: h,
      rotation: 0,
      fill: el.fill,
      stroke: el.stroke,
      strokeWidth: el.nodeType === "text" ? 0 : 1.5,
      borderRadius: el.borderRadius ?? 12,
      opacity: 1,
      text: el.text || "",
      ...(el.icon && { iconId: el.id }),
    };
    setSelectedIds([newObj.id]);
    setTool("select");
    commit([...objects, newObj], edges);
  };

  const applyTemplate = (tpl) => {
    if (
      objects.length &&
      !window.confirm("Replace this canvas with the template? You can undo this change.")
    )
      return;
    chooseTool("select");
    const nextObjects = tpl.content.objects.map((o) => ({ ...o }));
    const nextEdges = tpl.content.edges.map((e) => ({ ...e }));
    commit(nextObjects, nextEdges);
    fitToScreen(nextObjects);
    setTemplatesOpen(false);
  };

  const addEmbedObject = (embed) => {
    const stageRect = stageRef.current?.getBoundingClientRect();
    const cx = stageRect ? (stageRect.width / 2 - pan.x) / zoom : 240;
    const cy = stageRect ? (stageRect.height / 2 - pan.y) / zoom : 200;
    const newObj = {
      id: makeId("embed"),
      type: "embed",
      x: Math.round(cx - embed.width / 2),
      y: Math.round(cy - embed.height / 2),
      width: embed.width,
      height: embed.height,
      rotation: 0,
      fill: "#ffffff",
      stroke: "#cbd5e1",
      strokeWidth: 1,
      opacity: 1,
      embedUrl: embed.embedUrl,
      provider: embed.provider,
      text: embed.label,
    };
    setSelectedIds([newObj.id]);
    setTool("select");
    commit([...objects, newObj], edges);
  };

  const toggleStickyReaction = (objId, icon) => {
    const nextObjects = objects.map((o) => {
      if (o.id !== objId) return o;
      const reactions = { ...(o.reactions || {}) };
      reactions[icon] = (reactions[icon] || 0) + 1;
      return { ...o, reactions };
    });
    commit(nextObjects, edges);
  };

  const autoLayoutSelected = (layoutMode) => {
    const chosen = objects.filter((o) => selectedIds.includes(o.id) && o.type !== "path");
    if (chosen.length < 2) return;
    const gap = 28;
    const startX = Math.min(...chosen.map((o) => o.x));
    const startY = Math.min(...chosen.map((o) => o.y));
    const ordered = [...chosen].sort((a, b) => a.y - b.y || a.x - b.x);
    const updates = new Map();

    if (layoutMode === "row") {
      let cursorX = startX;
      ordered.forEach((o) => {
        updates.set(o.id, { x: Math.round(cursorX), y: Math.round(startY) });
        cursorX += (o.width || 140) + gap;
      });
    } else if (layoutMode === "column") {
      let cursorY = startY;
      ordered.forEach((o) => {
        updates.set(o.id, { x: Math.round(startX), y: Math.round(cursorY) });
        cursorY += (o.height || 100) + gap;
      });
    } else if (layoutMode === "grid") {
      const cols = Math.ceil(Math.sqrt(ordered.length));
      const cellW = Math.max(...ordered.map((o) => o.width || 140)) + gap;
      const cellH = Math.max(...ordered.map((o) => o.height || 100)) + gap;
      ordered.forEach((o, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        updates.set(o.id, {
          x: Math.round(startX + col * cellW),
          y: Math.round(startY + row * cellH),
        });
      });
    }

    commit(
      objects.map((o) => (updates.has(o.id) ? { ...o, ...updates.get(o.id) } : o)),
      edges,
    );
  };

  const alignSelected = (mode) => {
    if (selectedIds.length < 2) return;
    const chosen = objects.filter((o) => selectedIds.includes(o.id) && o.type !== "path");
    if (chosen.length < 2) return;
    const minX = Math.min(...chosen.map((o) => o.x));
    const maxX = Math.max(...chosen.map((o) => o.x + (o.width || 120)));
    const centerX = (minX + maxX) / 2;

    if (mode === "distH" || mode === "distV") {
      const sorted = [...chosen].sort((a, b) => (mode === "distH" ? a.x - b.x : a.y - b.y));
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const step =
        sorted.length > 1
          ? ((mode === "distH" ? last.x : last.y) - (mode === "distH" ? first.x : first.y)) /
            (sorted.length - 1)
          : 0;
      const map = new Map();
      sorted.forEach((o, i) => {
        map.set(
          o.id,
          mode === "distH" ? { x: Math.round(first.x + step * i) } : { y: Math.round(first.y + step * i) },
        );
      });
      commit(
        objects.map((o) => (map.has(o.id) ? { ...o, ...map.get(o.id) } : o)),
        edges,
      );
      return;
    }

    commit(
      objects.map((o) => {
        if (!selectedIds.includes(o.id) || o.type === "path") return o;
        if (mode === "left") return { ...o, x: minX };
        if (mode === "center") return { ...o, x: Math.round(centerX - (o.width || 120) / 2) };
        if (mode === "right") return { ...o, x: maxX - (o.width || 120) };
        return o;
      }),
      edges,
    );
  };

  const frames = useMemo(() => objects.filter((o) => o.type === "frame"), [objects]);

  const jumpToFrame = (idx) => {
    const f = frames[idx];
    const rect = stageRef.current?.getBoundingClientRect();
    if (!f || !rect) return;
    const z = Math.min(
      1.6,
      Math.max(
        0.5,
        Math.min((rect.width - 80) / (f.width || 360), (rect.height - 120) / (f.height || 260)),
      ),
    );
    setZoom(Number(z.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - (f.x + (f.width || 360) / 2) * z),
      y: Math.round(rect.height / 2 - (f.y + (f.height || 260) / 2) * z),
    });
    setPresentingIndex(idx);
  };

  const addImageFromFile = useCallback(
    (file, clientX, clientY) => {
      if (!file || !file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect) return;
        chooseTool("select");
        const x = ((clientX == null ? rect.width / 2 : clientX - rect.left) - pan.x) / zoom - 120;
        const y = ((clientY == null ? rect.height / 2 : clientY - rect.top) - pan.y) / zoom - 90;
        const newObj = {
          id: makeId("img"),
          type: "image",
          x: Math.round(x),
          y: Math.round(y),
          width: 240,
          height: 180,
          rotation: 0,
          src: reader.result,
          opacity: 1,
        };
        setSelectedIds([newObj.id]);
        commit([...objects, newObj], edges);
      };
      reader.readAsDataURL(file);
    },
    [chooseTool, commit, edges, objects, pan.x, pan.y, zoom],
  );

  // Ctrl/Cmd+V image paste support
  useEffect(() => {
    const onPaste = (e) => {
      if (!active || !hydratedRef.current || e.target?.isContentEditable) return;
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          addImageFromFile(item.getAsFile());
          break;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [active, addImageFromFile]);

  const clearBoard = () => {
    if (!objects.length) return;
    if (window.confirm("Clear all objects from this canvas?")) {
      chooseTool("select");
      fitToScreen([]);
      commit([], []);
    }
  };

  const groupSelected = () => {
    if (selectedIds.length < 2) return;
    const groupId = makeId("grp");
    const idSet = new Set(selectedIds);
    commit(
      objects.map((o) => (idSet.has(o.id) ? { ...o, groupId } : o)),
      edges,
    );
  };

  const ungroupSelected = () => {
    if (!selectedIds.length) return;
    const idSet = new Set(selectedIds);
    commit(
      objects.map((o) => {
        if (!idSet.has(o.id)) return o;
        const next = { ...o };
        delete next.groupId;
        return next;
      }),
      edges,
    );
  };

  const buildSvgMarkup = () => {
    const b = getBounds(objects);
    const pad = 40;
    const w = Math.max(400, b.maxX - b.minX + pad * 2);
    const h = Math.max(300, b.maxY - b.minY + pad * 2);
    const ox = -b.minX + pad;
    const oy = -b.minY + pad;

    const edgeMarkup = edges
      .map((edge) => {
        const a = objects.find((o) => o.id === edge.from);
        const c = objects.find((o) => o.id === edge.to);
        if (!a || !c) return "";
        const x1 = a.x + (a.width || 120) / 2 + ox;
        const y1 = a.y + (a.height || 80) / 2 + oy;
        const x2 = c.x + (c.width || 120) / 2 + ox;
        const y2 = c.y + (c.height || 80) / 2 + oy;
        const marker = edge.kind === "arrow" ? ` marker-end="url(#arr)"` : "";
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${edge.stroke || "#141413"}" stroke-width="${edge.strokeWidth || 2}"${marker} />`;
      })
      .join("");

    const objMarkup = objects
      .map((item) => {
        const o = cardContent(item);
        if (o.type === "path") {
          const d = pointsToPath((o.points || []).map((p) => ({ x: p.x + ox, y: p.y + oy })));
          return `<path d="${d}" fill="none" stroke="${o.stroke}" stroke-width="${o.strokeWidth || 2}" stroke-linecap="round" stroke-linejoin="round" opacity="${o.opacity ?? 1}" />`;
        }
        const x = o.x + ox;
        const y = o.y + oy;
        const ow = o.width || 120;
        const oh = o.height || 80;
        const rot = o.rotation ? ` transform="rotate(${o.rotation} ${x + ow / 2} ${y + oh / 2})"` : "";
        if (o.type === "circle") {
          return `<ellipse cx="${x + ow / 2}" cy="${y + oh / 2}" rx="${ow / 2}" ry="${oh / 2}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}" opacity="${o.opacity ?? 1}"${rot} />`;
        }
        if (o.type === "diamond") {
          const pts = `${x + ow / 2},${y} ${x + ow},${y + oh / 2} ${x + ow / 2},${y + oh} ${x},${y + oh / 2}`;
          return `<polygon points="${pts}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}" opacity="${o.opacity ?? 1}"${rot} />`;
        }
        if (o.type === "triangle") {
          const pts = `${x + ow / 2},${y} ${x + ow},${y + oh} ${x},${y + oh}`;
          return `<polygon points="${pts}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}" opacity="${o.opacity ?? 1}"${rot} />`;
        }
        if (o.type === "image") {
          return `<image href="${o.src}" x="${x}" y="${y}" width="${ow}" height="${oh}" opacity="${o.opacity ?? 1}"${rot} />`;
        }
        const rect = `<rect x="${x}" y="${y}" width="${ow}" height="${oh}" rx="10" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}" opacity="${o.opacity ?? 1}"${rot} />`;
        const size = Math.min(26, ow / 2, oh / 3);
        const icon = exportCardIcon(o.iconId, x + ow / 2, y + oh / 2 - (o.text ? 12 : 0), size);
        const text = o.text
          ? `<text x="${x + ow / 2}" y="${y + oh / 2 + (icon ? size / 2 + 4 : 0)}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="14" fill="#141413"${rot}>${o.text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`
          : "";
        return rect + (icon ? `<g${rot} opacity="${o.opacity ?? 1}">${icon}</g>` : "") + text;
      })
      .join("");

    return {
      width: w,
      height: h,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#141413"/></marker></defs><rect width="100%" height="100%" fill="#faf9f6"/>${edgeMarkup}${objMarkup}</svg>`,
    };
  };

  const exportSvg = () => {
    const { svg } = buildSvgMarkup();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || "canvas").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPng = () => {
    const { svg, width, height } = buildSvgMarkup();
    const img = new window.Image();
    const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = width * 2;
      c.height = height * 2;
      const ctx = c.getContext("2d");
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      const a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = `${(title.trim() || "canvas").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      a.click();
    };
    img.src = svgUrl;
  };

  const selectedObj = useMemo(
    () => (selectedIds.length === 1 ? objects.find((o) => o.id === selectedIds[0]) : null),
    [objects, selectedIds],
  );

  useEffect(() => {
    onSaveStatus?.(saveState);
  }, [onSaveStatus, saveState]);

  useImperativeHandle(
    ref,
    () => ({
      retrySave() {
        if (hydratedRef.current) persist(titleRef.current, objects, edges);
      },
      addNote(text) {
        if (loading || error || !stageRef.current) return false;
        const { width, height } = stageRef.current.getBoundingClientRect();
        const w = 230;
        const lines = text
          .split("\n")
          .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 24)), 0);
        const h = Math.max(140, 42 + 22 * lines);
        const note = {
          id: makeId("sticky"),
          type: "sticky",
          text,
          width: w,
          height: h,
          x: Math.round((width / 2 - pan.x) / zoom - w / 2) + (objects.length % 5) * 12,
          y: Math.round((height / 2 - pan.y) / zoom - h / 2) + (objects.length % 5) * 12,
          fill: "#fef3c7",
          stroke: "#d97706",
          strokeWidth: 1.5,
          opacity: 1,
          rotation: 0,
        };
        chooseTool("select");
        setSelectedIds([note.id]);
        commit([...objects, note], edges);
        return true;
      },
    }),
    [loading, error, pan, zoom, objects, edges, chooseTool, commit, persist],
  );

  const selectionText = split
    ? objects
        .filter((o) => selectedIds.includes(o.id))
        .map((o) => cardContent(o).text?.trim())
        .filter(Boolean)
        .join("\n")
    : "";
  const minimapBounds = useMemo(() => getBounds(objects), [objects]);

  if (error && !loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <IconCanvas className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">{error}</h1>
        <Link
          href="/dashboard/canvases"
          className="mt-6 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-white hover:bg-foreground/90"
        >
          Back to Canvases
        </Link>
      </div>
    );
  }

  return (
    <div className="cw-root flex h-dvh flex-col overflow-hidden bg-background">
      {/* Top Bar */}
      <header className="cw-header">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link
            href="/dashboard/canvases"
            className="flex shrink-0 items-center rounded-lg p-1 hover:bg-surface-muted"
            title="Back to Canvases"
          >
            <BrandMark className="h-6 w-6" />
          </Link>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              const nextTitle = e.target.value;
              setTitle(nextTitle);
              scheduleSave(nextTitle, objects, edges);
              sendEvent({ type: "canvas_title", title: nextTitle });
            }}
            aria-label="Canvas title"
            className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm font-semibold text-foreground outline-none hover:bg-surface-muted/70 focus:bg-background focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex ${
              saveState === "saving"
                ? "bg-amber-50 text-amber-700"
                : saveState === "error"
                  ? "bg-rose-50 text-rose-700"
                  : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {saveState === "saved" && <IconCheck className="h-3 w-3" />}
            {saveState === "saving" ? "Saving…" : saveState === "error" ? "Error" : "Saved"}
          </span>

          {!split && onSplit && (
            <button
              className="writing-launch"
              title="Open document alongside"
              aria-label="Open document alongside"
              onClick={onSplit}
            >
              <IconDoc />
              <span>Document</span>
            </button>
          )}
          <button title="Undo (Ctrl/⌘+Z)" aria-label="Undo" disabled={!past.length} onClick={undo}>
            <Glyph name="undo" />
          </button>
          <button title="Redo (Ctrl/⌘+Shift+Z)" aria-label="Redo" disabled={!future.length} onClick={redo}>
            <Glyph name="redo" />
          </button>
          <button className="cw-wide" onClick={() => setTemplatesOpen(true)}>
            <Glyph name="templates" />
            Templates
          </button>
          {frames.length > 0 && (
            <button className="cw-wide" onClick={() => jumpToFrame(0)}>
              Present
            </button>
          )}
          <button title="Comments" aria-label="Comments" onClick={() => setCollabOpen(!collabOpen)}>
            <Glyph name="comments" />
          </button>
          <Menu name="more" label="Canvas options">
            <button className="cw-small" onClick={() => setTemplatesOpen(true)}>
              Templates
            </button>
            {frames.length > 0 && (
              <button className="cw-small" onClick={() => jumpToFrame(0)}>
                Present frames
              </button>
            )}
            <button onClick={exportPng}>Download PNG</button>
            <button onClick={exportSvg}>Download SVG</button>
            <button onClick={sendToDoc} disabled={sendingToDoc}>
              {sendingToDoc ? "Sending…" : "Create document from board"}
            </button>
            <hr />
            <button onClick={() => setGridMode(gridMode === "dots" ? "plain" : "dots")}>
              Dot grid <kbd>{gridMode === "dots" ? "On" : "Off"}</kbd>
            </button>
            <button onClick={() => setSnapToGrid(!snapToGrid)}>
              Snap to grid <kbd>{snapToGrid ? "On" : "Off"}</kbd>
            </button>
            <button onClick={() => setShowMap(!showMap)}>
              Minimap <kbd>{showMap ? "On" : "Off"}</kbd>
            </button>
            <button onClick={() => zoomAt(1)}>Reset zoom</button>
            <hr />
            <button style={{ color: "#be3546" }} onClick={clearBoard}>
              Clear canvas
            </button>
          </Menu>
          <button className="cw-share" onClick={() => setShareOpen(true)}>
            Share
          </button>
          <Suspense fallback={<div className="h-7 w-7 rounded-full bg-surface-muted" />}>
            <UserButton />
          </Suspense>
        </div>
      </header>

      {/* Workspace Body: Left Elements Sidebar + Main Canvas Stage */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <CanvasElementsSidebar
          open={elementsOpen}
          onClose={() => setElementsOpen(false)}
          onAddElement={(el) => {
            addElementFromSidebar(el);
            if (window.innerWidth < 900) setElementsOpen(false);
          }}
        />

        {/* Main Canvas Stage */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerLeave={(e) => {
            handleStagePointerUp(e);
            sendCursorLeave();
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer?.files?.[0];
            if (file) addImageFromFile(file, e.clientX, e.clientY);
          }}
          style={
            gridMode === "dots"
              ? {
                  backgroundPosition: `${pan.x}px ${pan.y}px`,
                  backgroundSize: `${16 * zoom}px ${16 * zoom}px`,
                }
              : undefined
          }
          className={`cw-stage relative h-full min-w-0 flex-1 touch-none overflow-hidden bg-background ${
            gridMode === "dots" ? "dot-grid" : ""
          } ${
            tool === "hand"
              ? "cursor-grab active:cursor-grabbing"
              : tool === "eraser"
                ? "cursor-cell"
                : tool === "pen" || tool === "line" || tool === "arrow"
                  ? "cursor-crosshair"
                  : "cursor-default"
          }`}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-muted">
              Loading canvas…
            </div>
          ) : (
            <div
              className="absolute inset-0 origin-top-left"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            >
              {/* SVG Layer for Paths & Connectors */}
              <svg
                ref={svgRef}
                className="pointer-events-none absolute inset-0 h-[5000px] w-[5000px] overflow-visible"
              >
                <defs>
                  <marker
                    id="canvas-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M0,0 L8,4 L0,8 Z" fill="#141413" />
                  </marker>
                </defs>

                {edges.map((edge) => {
                  const a = objects.find((o) => o.id === edge.from);
                  const c = objects.find((o) => o.id === edge.to);
                  if (!a || !c) return null;
                  const acx = a.x + (a.width || 120) / 2;
                  const acy = a.y + (a.height || 80) / 2;
                  const ccx = c.x + (c.width || 120) / 2;
                  const ccy = c.y + (c.height || 80) / 2;
                  const cw = (c.width || 120) / 2;
                  const ch = (c.height || 80) / 2;
                  const vx = ccx - acx;
                  const vy = ccy - acy;
                  // Stop arrowhead on the outer edge of target box so it's never hidden underneath
                  const scale =
                    Math.abs(vx) * ch > Math.abs(vy) * cw
                      ? cw / Math.max(1, Math.abs(vx))
                      : ch / Math.max(1, Math.abs(vy));
                  const x1 = acx;
                  const y1 = acy;
                  const x2 = ccx - vx * Math.min(1, scale);
                  const y2 = ccy - vy * Math.min(1, scale);
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2;
                  const d =
                    edge.style === "elbow"
                      ? `M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}`
                      : edge.style === "curved"
                        ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
                        : `M ${x1} ${y1} L ${x2} ${y2}`;
                  return (
                    <g
                      key={edge.id}
                      className="pointer-events-auto cursor-pointer"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        const nextLabel = window.prompt("Connector label:", edge.label || "");
                        if (nextLabel !== null) {
                          commit(
                            objects,
                            edges.map((item) =>
                              item.id === edge.id ? { ...item, label: nextLabel.trim() } : item,
                            ),
                          );
                        }
                      }}
                    >
                      <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                      <path
                        d={d}
                        fill="none"
                        stroke={edge.stroke || "#141413"}
                        strokeWidth={edge.strokeWidth || 2}
                        markerEnd={edge.kind === "arrow" ? "url(#canvas-arrow)" : undefined}
                      />
                      {edge.label && (
                        <text
                          x={mx}
                          y={my - 6}
                          textAnchor="middle"
                          fontSize="11"
                          fill="#141413"
                          className="font-medium"
                        >
                          {edge.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {objects
                  .filter((o) => o.type === "path")
                  .map((p) => (
                    <path
                      key={p.id}
                      d={pointsToPath(p.points)}
                      fill="none"
                      stroke={p.stroke}
                      strokeWidth={p.strokeWidth || 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={p.opacity ?? 1}
                      className="pointer-events-stroke cursor-pointer"
                      onPointerDown={(e) => handleObjectPointerDown(e, p)}
                    />
                  ))}

                {activePath &&
                  (activePath.id === "__preview_line__" ? (
                    <line
                      x1={activePath.x1}
                      y1={activePath.y1}
                      x2={activePath.x2}
                      y2={activePath.y2}
                      stroke={activePath.stroke || "#141413"}
                      strokeWidth={activePath.strokeWidth || 2}
                      strokeLinecap="round"
                      markerEnd={activePath.kind === "arrow" ? "url(#canvas-arrow)" : undefined}
                    />
                  ) : (
                    <path
                      d={pointsToPath(activePath.points)}
                      fill="none"
                      stroke={activePath.stroke}
                      strokeWidth={activePath.strokeWidth || 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}

                {marquee && (
                  <rect
                    x={marquee.x}
                    y={marquee.y}
                    width={marquee.w}
                    height={marquee.h}
                    fill="rgba(47,85,255,0.08)"
                    stroke="#2f55ff"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                )}
              </svg>

              {/* Interactive Shape / Sticky / Text / Image Objects */}
              {objects
                .filter((o) => o.type !== "path")
                .map((item) => {
                  const obj = cardContent(item);
                  const isSelected = selectedIds.includes(obj.id);
                  const w = obj.width || 150;
                  const h = obj.height || 100;

                  return (
                    <div
                      key={obj.id}
                      onPointerDown={(e) => handleObjectPointerDown(e, obj)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (tool === "select" && !["image", "embed", "arrow", "line"].includes(obj.type))
                          setEditingId(obj.id);
                      }}
                      style={{
                        left: obj.x,
                        top: obj.y,
                        width: w,
                        height: h,
                        opacity: obj.opacity ?? 1,
                        transform: `rotate(${obj.rotation || 0}deg)`,
                      }}
                      className={`absolute select-none ${
                        isSelected ? "ring-2 ring-accent ring-offset-2" : ""
                      }`}
                    >
                      {/* Shape Visual */}
                      {obj.type === "circle" ? (
                        <svg className="h-full w-full overflow-visible">
                          <ellipse
                            cx={w / 2}
                            cy={h / 2}
                            rx={w / 2}
                            ry={h / 2}
                            fill={obj.fill}
                            stroke={obj.stroke}
                            strokeWidth={obj.strokeWidth}
                          />
                        </svg>
                      ) : obj.type === "arrow" || obj.type === "line" ? (
                        <svg className="h-full w-full overflow-visible">
                          <defs>
                            <marker
                              id={`arrow-${obj.id}`}
                              markerWidth="8"
                              markerHeight="8"
                              refX="7"
                              refY="4"
                              orient="auto"
                            >
                              <path d="M0,0 L8,4 L0,8 Z" fill={obj.stroke || "#141413"} />
                            </marker>
                          </defs>
                          <line
                            x1={obj.x1 ?? 0}
                            y1={obj.y1 ?? h / 2}
                            x2={obj.x2 ?? w}
                            y2={obj.y2 ?? h / 2}
                            stroke="transparent"
                            strokeWidth={14}
                          />
                          <line
                            x1={obj.x1 ?? 0}
                            y1={obj.y1 ?? h / 2}
                            x2={obj.x2 ?? w}
                            y2={obj.y2 ?? h / 2}
                            stroke={obj.stroke || "#141413"}
                            strokeWidth={obj.strokeWidth || 2}
                            strokeLinecap="round"
                            markerEnd={obj.type === "arrow" ? `url(#arrow-${obj.id})` : undefined}
                          />
                        </svg>
                      ) : obj.type === "diamond" ? (
                        <svg className="h-full w-full overflow-visible">
                          <polygon
                            points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`}
                            fill={obj.fill}
                            stroke={obj.stroke}
                            strokeWidth={obj.strokeWidth}
                          />
                        </svg>
                      ) : obj.type === "triangle" ? (
                        <svg className="h-full w-full overflow-visible">
                          <polygon
                            points={`${w / 2},0 ${w},${h} 0,${h}`}
                            fill={obj.fill}
                            stroke={obj.stroke}
                            strokeWidth={obj.strokeWidth}
                          />
                        </svg>
                      ) : obj.type === "embed" ? (
                        <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
                          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-surface-muted/70 px-2.5 py-1.5 text-[10px]">
                            <span className="truncate font-semibold text-foreground">
                              {obj.provider ? `${obj.provider} · ` : ""}
                              {obj.text || "Embed"}
                            </span>
                            <a
                              href={obj.embedUrl}
                              target="_blank"
                              rel="noreferrer"
                              onPointerDown={(e) => e.stopPropagation()}
                              className="shrink-0 font-medium text-accent hover:underline"
                            >
                              Open ↗
                            </a>
                          </div>
                          <div className="relative min-h-0 flex-1 bg-background">
                            <iframe
                              src={obj.embedUrl}
                              title={obj.text || "Embedded content"}
                              className={`h-full w-full border-0 ${
                                isSelected ? "pointer-events-auto" : "pointer-events-none"
                              }`}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        </div>
                      ) : obj.type === "image" ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={obj.src}
                          alt=""
                          draggable={false}
                          className="h-full w-full rounded-lg object-contain pointer-events-none"
                        />
                      ) : (
                        <div
                          className={`h-full w-full rounded-xl ${obj.type === "sticky" ? "shadow-sm" : ""}`}
                          style={{
                            backgroundColor: obj.fill,
                            borderRadius: `${obj.borderRadius ?? 12}px`,
                            border:
                              obj.type === "text" ? "none" : `${obj.strokeWidth}px solid ${obj.stroke}`,
                          }}
                        />
                      )}

                      {/* Inline Text Overlay */}
                      {obj.type !== "image" &&
                        obj.type !== "embed" &&
                        obj.type !== "arrow" &&
                        obj.type !== "line" &&
                        (editingId === obj.id ? (
                          <textarea
                            autoFocus
                            onFocus={(e) => e.target.select()}
                            value={obj.text || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              const nextObjects = objects.map((o) =>
                                o.id === obj.id ? { ...obj, text: val } : o,
                              );
                              setObjects(nextObjects);
                              scheduleSave(titleRef.current, nextObjects, edges);
                              broadcastCanvasLive(nextObjects, edges);
                            }}
                            onBlur={() => {
                              setEditingId(null);
                              broadcastCanvasLive(objects, edges, true);
                            }}
                            onPointerDown={(e) => e.stopPropagation()}
                            className="absolute inset-1 resize-none bg-transparent p-2 text-center text-sm font-medium text-foreground outline-none"
                          />
                        ) : (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden p-2 text-center text-sm font-medium whitespace-pre-wrap text-foreground">
                            {obj.iconId ? (
                              <span className="flex flex-col items-center gap-1.5">
                                <CardIcon id={obj.iconId} size={Math.min(26, w / 2, h / 3)} />
                                {obj.text}
                              </span>
                            ) : (
                              obj.text
                            )}
                          </div>
                        ))}

                      {/* Sticky note votes */}
                      {obj.type === "sticky" && (
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-border bg-surface/95 px-1.5 py-0.5 shadow-sm backdrop-blur-xs"
                        >
                          {STICKY_REACTIONS.map(({ icon, label, legacy }) => {
                            const oldKey =
                              String.fromCodePoint(legacy) + (legacy === 0x2764 ? "\ufe0f" : "");
                            const count = (obj.reactions?.[icon] || 0) + (obj.reactions?.[oldKey] || 0);
                            return (
                              <button
                                key={icon}
                                type="button"
                                onClick={() => toggleStickyReaction(obj.id, icon)}
                                title={label}
                                aria-label={label}
                                className={`inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-[10px] leading-none transition-colors hover:bg-surface-muted ${
                                  count > 0
                                    ? "bg-accent-soft/70 font-semibold text-accent"
                                    : "text-muted opacity-75 hover:opacity-100"
                                }`}
                              >
                                <CanvasIcon name={icon} size={15} />
                                {count > 0 && <span>{count}</span>}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Transform Handles */}
                      {isSelected && selectedIds.length === 1 && (
                        <>
                          <div
                            onPointerDown={(e) => handleRotateDown(e, obj)}
                            title="Rotate"
                            className="absolute -top-6 left-1/2 h-3.5 w-3.5 -translate-x-1/2 cursor-grab rounded-full border-2 border-accent bg-white shadow-xs"
                          />
                          <div
                            onPointerDown={(e) => handleResizeDown(e, obj)}
                            title="Resize"
                            className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border-2 border-accent bg-white shadow-xs"
                          />
                        </>
                      )}
                    </div>
                  );
                })}

              {/* Presenter Laser Pointer Trail */}
              {laserPoints.length > 0 && (
                <svg
                  className="pointer-events-none absolute left-0 top-0 z-50 overflow-visible"
                  width="1"
                  height="1"
                >
                  {laserPoints.map((pt, idx) => {
                    const prev = laserPoints[idx - 1];
                    if (!prev || pt.ts - prev.ts > 220) return null;
                    const opacity = Math.max(0.15, (idx + 1) / laserPoints.length);
                    return (
                      <line
                        key={`laser-${pt.ts}-${idx}`}
                        x1={prev.x}
                        y1={prev.y}
                        x2={pt.x}
                        y2={pt.y}
                        stroke={pt.color || "#ef4444"}
                        strokeWidth={Math.max(2, 6 * opacity)}
                        strokeLinecap="round"
                        opacity={opacity}
                      />
                    );
                  })}
                  {laserPoints.length > 0 &&
                    (() => {
                      const head = laserPoints[laserPoints.length - 1];
                      return (
                        <g>
                          <circle cx={head.x} cy={head.y} r="9" fill="#ef4444" opacity="0.28" />
                          <circle cx={head.x} cy={head.y} r="4" fill="#ef4444" />
                        </g>
                      );
                    })()}
                </svg>
              )}

              <LiveCursors store={cursorStore} zoom={zoom} />
            </div>
          )}

          {/* Connect Hint + Connector Style */}
          {(tool === "line" || tool === "arrow") && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="whitespace-nowrap absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-accent/30 bg-surface px-4 py-1.5 text-xs font-medium text-accent shadow-sm"
            >
              <span>{connectFrom ? "Click second object" : "Drag or pick two objects"}</span>
              <select
                value={connectorStyle}
                onChange={(e) => setConnectorStyle(e.target.value)}
                className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] text-foreground"
              >
                <option value="straight">Straight</option>
                <option value="curved">Curved</option>
                <option value="elbow">Elbow</option>
              </select>
            </div>
          )}

          {/* Frame Presentation Controls */}
          {presentingIndex !== null && frames.length > 0 && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed left-1/2 top-16 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-foreground px-4 py-1.5 text-xs text-white shadow-lg"
            >
              <span>
                Frame {presentingIndex + 1}/{frames.length}: {frames[presentingIndex]?.text || "Untitled"}
              </span>
              <button
                type="button"
                onClick={() => jumpToFrame((presentingIndex - 1 + frames.length) % frames.length)}
                className="rounded px-2 py-0.5 hover:bg-white/15"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => jumpToFrame((presentingIndex + 1) % frames.length)}
                className="rounded px-2 py-0.5 hover:bg-white/15"
              >
                →
              </button>
              <button
                type="button"
                onClick={() => setPresentingIndex(null)}
                className="rounded px-2 py-0.5 text-white/80 hover:bg-white/15"
              >
                Exit
              </button>
            </div>
          )}

          {/* Right Properties Inspector */}
          {selectedIds.length > 0 && tool === "select" && !editingId && (
            <>
              <button
                className="cw-edit"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setPropertiesOpen(!propertiesOpen)}
              >
                {propertiesOpen ? "Done" : "Properties"}
              </button>
              <aside
                data-open={propertiesOpen}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="cw-inspector absolute right-4 top-4 z-20 w-56 rounded-2xl border border-border bg-surface/95 p-4 text-xs canvas-shadow backdrop-blur-md"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-semibold text-foreground">
                    {selectedIds.length > 1
                      ? `${selectedIds.length} selected`
                      : selectedObj?.type || "Properties"}
                  </span>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                    title="Delete"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-3">
                  {selectionText && (
                    <button
                      type="button"
                      className="writing-launch w-full"
                      onClick={() => {
                        setPropertiesOpen(false);
                        onWrite(selectionText);
                      }}
                    >
                      <IconDoc />
                      Copy to document
                    </button>
                  )}
                  {selectedObj &&
                    !["image", "embed", "arrow", "line", "path"].includes(selectedObj.type) && (
                      <button
                        type="button"
                        className="w-full rounded-lg bg-accent-soft py-2 font-medium text-accent"
                        onClick={() => setEditingId(selectedObj.id)}
                      >
                        Edit text
                      </button>
                    )}
                  <div>
                    <div className="mb-1 text-[11px] font-medium text-muted">Fill</div>
                    <div className="flex flex-wrap gap-1">
                      {SWATCHES.slice(0, 5).map((hex) => (
                        <button
                          key={`fill-${hex}`}
                          type="button"
                          onClick={() => updateSelectedProp("fill", hex)}
                          aria-label={"Fill " + hex}
                          style={{ backgroundColor: hex }}
                          className="h-5 w-5 rounded border border-border"
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-[11px] font-medium text-muted">Border</div>
                    <div className="flex flex-wrap gap-1">
                      {SWATCHES.slice(5).map((hex) => (
                        <button
                          key={`stroke-${hex}`}
                          type="button"
                          onClick={() => updateSelectedProp("stroke", hex)}
                          aria-label={"Border " + hex}
                          style={{ backgroundColor: hex }}
                          className="h-5 w-5 rounded border border-border"
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 flex justify-between text-[11px] text-muted">
                      <span>Thickness</span>
                      <span>{selectedObj?.strokeWidth ?? defaults.strokeWidth}px</span>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={selectedObj?.strokeWidth ?? defaults.strokeWidth}
                      onChange={(e) => updateSelectedProp("strokeWidth", Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="mb-1 flex justify-between text-[11px] text-muted">
                      <span>Opacity</span>
                      <span>{Math.round((selectedObj?.opacity ?? defaults.opacity) * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedObj?.opacity ?? defaults.opacity}
                      onChange={(e) => updateSelectedProp("opacity", Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="mb-1 flex justify-between text-[11px] text-muted">
                      <span>Radius</span>
                      <span>{selectedObj?.borderRadius ?? 12}px</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      value={selectedObj?.borderRadius ?? 12}
                      onChange={(e) => updateSelectedProp("borderRadius", Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="mb-1 flex justify-between text-[11px] text-muted">
                      <span>Rotation</span>
                      <button
                        type="button"
                        onClick={() => updateSelectedProp("rotation", 0)}
                        className="font-mono text-accent hover:underline"
                      >
                        {selectedObj?.rotation || 0}° (reset)
                      </button>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 border-t border-border pt-2.5">
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={toggleLockSelected}
                      className={`rounded-lg border px-2 py-1 ${
                        selectedObj?.locked
                          ? "border-amber-300 bg-amber-50 text-amber-800"
                          : "border-border bg-background hover:bg-surface-muted"
                      }`}
                    >
                      {selectedObj?.locked ? "Unlock" : "Lock"}
                    </button>
                    <button
                      type="button"
                      onClick={bringToFront}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted"
                    >
                      To front
                    </button>
                    <button
                      type="button"
                      onClick={sendToBack}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted"
                    >
                      To back
                    </button>
                    <button
                      type="button"
                      onClick={bringForward}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted"
                    >
                      Forward
                    </button>
                    <button
                      type="button"
                      onClick={sendBackward}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted"
                    >
                      Backward
                    </button>
                    <button
                      type="button"
                      onClick={groupSelected}
                      disabled={selectedIds.length < 2}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted disabled:opacity-40"
                    >
                      Group
                    </button>
                    <button
                      type="button"
                      onClick={ungroupSelected}
                      className="rounded-lg border border-border bg-background px-2 py-1 hover:bg-surface-muted"
                    >
                      Ungroup
                    </button>
                  </div>

                  {selectedIds.length >= 2 && (
                    <div className="border-t border-border pt-2.5">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Align &amp; Distribute
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => alignSelected("left")}
                          className="rounded border border-border px-1.5 py-1 hover:bg-surface-muted"
                        >
                          Left
                        </button>
                        <button
                          type="button"
                          onClick={() => alignSelected("center")}
                          className="rounded border border-border px-1.5 py-1 hover:bg-surface-muted"
                        >
                          Center
                        </button>
                        <button
                          type="button"
                          onClick={() => alignSelected("right")}
                          className="rounded border border-border px-1.5 py-1 hover:bg-surface-muted"
                        >
                          Right
                        </button>
                        <button
                          type="button"
                          onClick={() => alignSelected("distH")}
                          className="col-span-3 rounded border border-border px-1.5 py-1 hover:bg-surface-muted"
                        >
                          Distribute Horizontally
                        </button>
                        <button
                          type="button"
                          onClick={() => alignSelected("distV")}
                          className="col-span-3 rounded border border-border px-1.5 py-1 hover:bg-surface-muted"
                        >
                          Distribute Vertically
                        </button>
                      </div>
                      <p className="mb-1.5 mt-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Smart Auto-Layout
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => autoLayoutSelected("row")}
                          className="rounded border border-border px-1.5 py-1 font-medium hover:border-accent/40 hover:bg-accent-soft/50 hover:text-accent"
                        >
                          Row
                        </button>
                        <button
                          type="button"
                          onClick={() => autoLayoutSelected("column")}
                          className="rounded border border-border px-1.5 py-1 font-medium hover:border-accent/40 hover:bg-accent-soft/50 hover:text-accent"
                        >
                          Column
                        </button>
                        <button
                          type="button"
                          onClick={() => autoLayoutSelected("grid")}
                          className="rounded border border-border px-1.5 py-1 font-medium hover:border-accent/40 hover:bg-accent-soft/50 hover:text-accent"
                        >
                          Grid
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </aside>
            </>
          )}

          {showMap && objects.length > 0 && !selectedIds.length && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-4 right-4 z-20 h-24 w-36 overflow-hidden rounded-xl border border-border bg-surface/90 p-1 shadow-sm backdrop-blur-xs"
            >
              <svg
                viewBox={`${minimapBounds.minX - 60} ${minimapBounds.minY - 60} ${Math.max(400, minimapBounds.maxX - minimapBounds.minX + 120)} ${Math.max(260, minimapBounds.maxY - minimapBounds.minY + 120)}`}
                className="h-full w-full"
              >
                {objects.map((o) =>
                  o.type === "path" ? null : (
                    <rect
                      key={`mm-${o.id}`}
                      x={o.x}
                      y={o.y}
                      width={o.width || 120}
                      height={o.height || 80}
                      rx="8"
                      fill={o.fill === "transparent" ? "#94a3b8" : o.fill || "#cbd5e1"}
                      stroke="#94a3b8"
                      strokeWidth="6"
                    />
                  ),
                )}
              </svg>
            </div>
          )}
          {!loading && !objects.length && showStarters && !elementsOpen && (
            <div className="cw-start" onPointerDown={(e) => e.stopPropagation()}>
              <h2>Start with a template</h2>
              <div>
                {CANVAS_TEMPLATES.slice(0, 3).map((tpl) => (
                  <TemplateTile key={tpl.id} tpl={tpl} apply={applyTemplate} getBounds={getBounds} />
                ))}
              </div>
              <button onClick={() => setTemplatesOpen(true)}>Browse templates</button>
              <button onClick={() => setShowStarters(false)}>Start blank</button>
            </div>
          )}
          <div onPointerDown={(e) => e.stopPropagation()}>
            <div className="cw-bar cw-zoom">
              <button aria-label="Zoom out" disabled={zoom <= 0.25} onClick={() => zoomAt(zoom - 0.1)}>
                <Glyph name="minus" />
              </button>
              <button title="Reset zoom" onClick={() => zoomAt(1)}>
                {Math.round(zoom * 100)}%
              </button>
              <button aria-label="Zoom in" disabled={zoom >= 3} onClick={() => zoomAt(zoom + 0.1)}>
                <Glyph name="add" />
              </button>
              <i />
              <button title="Fit to screen" aria-label="Fit to screen" onClick={() => fitToScreen(objects)}>
                <Glyph name="fit" />
              </button>
            </div>
            <ToolDock
              tools={TOOLS}
              tool={tool}
              choose={chooseTool}
              elements={elementsOpen}
              toggleElements={() => setElementsOpen(!elementsOpen)}
              upload={() => imageInputRef.current?.click()}
              embed={() => setEmbedOpen(true)}
            />
            <input
              hidden
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                addImageFromFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </div>
      <CanvasEmbedModal open={embedOpen} onClose={() => setEmbedOpen(false)} onEmbed={addEmbedObject} />
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        fileId={canvasId}
        title={title}
        type="canvas"
      />
      <CollabPanel
        open={collabOpen}
        onClose={() => setCollabOpen(false)}
        resourceId={canvasId}
        resourceType="canvas"
        anchor={selectedIds.length === 1 ? `Object ${selectedIds[0]}` : ""}
        viewport={{ pan, zoom }}
        onFollowViewport={(vp) => {
          if (vp?.pan) setPan(vp.pan);
          if (typeof vp?.zoom === "number") setZoom(vp.zoom);
        }}
      />

      {templatesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
          onClick={() => setTemplatesOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-auto rounded-2xl border border-border bg-surface p-6 canvas-shadow"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              aria-label="Close templates"
              className="float-right"
              onClick={() => setTemplatesOpen(false)}
            >
              <Glyph name="close" />
            </button>
            <h2 className="text-base font-semibold">Canvas templates</h2>
            <p className="mt-1 text-xs text-muted">
              {objects.length
                ? "Applying a template replaces the current board. Undo restores it."
                : "Choose a layout to get started."}
            </p>
            <div className="cw-gallery">
              {CANVAS_TEMPLATES.map((tpl) => (
                <TemplateTile key={tpl.id} tpl={tpl} apply={applyTemplate} getBounds={getBounds} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
