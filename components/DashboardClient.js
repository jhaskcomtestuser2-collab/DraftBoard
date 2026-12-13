"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import TemplatesGalleryModal from "./TemplatesGalleryModal";
import {
  IconCanvas,
  IconClose,
  IconCopy,
  IconDoc,
  IconEdit,
  IconGrid,
  IconList,
  IconMore,
  IconPlus,
  IconSearch,
  IconTrash,
} from "./Icons";

function formatRelativeDate(dateStr) {
  if (!dateStr) return "Just now";
  const date = new Date(dateStr);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function FileThumbnail({ type, preview }) {
  if (type === "canvas") {
    const objects = preview?.objects || [];
    const edges = preview?.edges || [];
    if (objects.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const o of objects) {
        if (o.type === "path") continue;
        minX = Math.min(minX, o.x);
        minY = Math.min(minY, o.y);
        maxX = Math.max(maxX, o.x + (o.width || 120));
        maxY = Math.max(maxY, o.y + (o.height || 80));
      }
      const hasBounds = Number.isFinite(minX);
      const vx = hasBounds ? minX - 40 : 0;
      const vy = hasBounds ? minY - 40 : 0;
      const vw = hasBounds ? Math.max(400, maxX - minX + 80) : 800;
      const vh = hasBounds ? Math.max(240, maxY - minY + 80) : 400;

      return (
        <div className="relative h-28 overflow-hidden border-b border-border bg-[#fafaf8] dot-grid p-2">
          <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} className="h-full w-full">
            {edges.map((e) => {
              const a = objects.find((o) => o.id === e.from);
              const b = objects.find((o) => o.id === e.to);
              if (!a || !b) return null;
              return (
                <line
                  key={e.id}
                  x1={a.x + (a.width || 120) / 2}
                  y1={a.y + (a.height || 80) / 2}
                  x2={b.x + (b.width || 120) / 2}
                  y2={b.y + (b.height || 80) / 2}
                  stroke="#64748b"
                  strokeWidth="4"
                />
              );
            })}
            {objects.map((o, idx) => {
              if (o.type === "path" || o.type === "image") return null;
              if (o.type === "circle") {
                return (
                  <ellipse
                    key={o.id || idx}
                    cx={o.x + o.width / 2}
                    cy={o.y + o.height / 2}
                    rx={o.width / 2}
                    ry={o.height / 2}
                    fill={o.fill}
                    stroke={o.stroke}
                    strokeWidth="4"
                  />
                );
              }
              if (o.type === "diamond") {
                const pts = `${o.x + o.width / 2},${o.y} ${o.x + o.width},${o.y + o.height / 2} ${o.x + o.width / 2},${o.y + o.height} ${o.x},${o.y + o.height / 2}`;
                return (
                  <polygon
                    key={o.id || idx}
                    points={pts}
                    fill={o.fill}
                    stroke={o.stroke}
                    strokeWidth="4"
                  />
                );
              }
              return (
                <rect
                  key={o.id || idx}
                  x={o.x}
                  y={o.y}
                  width={o.width}
                  height={o.height}
                  rx="10"
                  fill={o.fill === "transparent" ? "#e2e8f0" : o.fill}
                  stroke={o.stroke === "transparent" ? "#94a3b8" : o.stroke}
                  strokeWidth="3"
                />
              );
            })}
          </svg>
        </div>
      );
    }

    return (
      <div className="flex h-28 items-center justify-center border-b border-border bg-[#fafaf8] dot-grid text-[11px] text-muted">
        Empty canvas
      </div>
    );
  }

  const snippet = preview?.text || "";
  return (
    <div className="flex h-28 flex-col justify-start overflow-hidden border-b border-border bg-white p-4">
      {snippet ? (
        <p className="line-clamp-4 text-[11.5px] leading-[1.55] text-muted">
          {snippet}
        </p>
      ) : (
        <p className="text-[11px] italic text-muted/60">Empty document</p>
      )}
    </div>
  );
}

export default function DashboardClient({ filterType = "all", title, subtitle }) {
  const router = useRouter();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid");
  const [creating, setCreating] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [folders, setFolders] = useState([]);
  const [activeFolderId, setActiveFolderId] = useState("all");
  const [newFolderName, setNewFolderName] = useState("");
  const [activeTag, setActiveTag] = useState("all");
  const [tagDrafts, setTagDrafts] = useState({});
  const [activeWorkspaceId, setActiveWorkspaceId] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (filterType === "document" || filterType === "canvas") {
      params.set("type", filterType);
    }
    const query = params.toString();

    fetch(`/api/files${query ? `?${query}` : ""}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Unable to load workspace files");
        }
        return res.json();
      })
      .then((data) => {
        if (active) {
          setFiles(Array.isArray(data.files) ? data.files : []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Something went wrong");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [filterType]);

  useEffect(() => {
    const closeMenu = () => setMenuId(null);
    if (menuId) {
      window.addEventListener("click", closeMenu);
      return () => window.removeEventListener("click", closeMenu);
    }
  }, [menuId]);

  const handleCreateFromTemplate = async (type, title, content) => {
    setTemplatesOpen(false);
    setCreating(type);
    setError("");
    try {
      const res = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, title, content }),
      });
      if (!res.ok) throw new Error("Failed to create from template");
      const data = await res.json();
      const target =
        data.file.type === "canvas"
          ? `/canvas/${data.file.id}`
          : `/document/${data.file.id}`;
      router.push(target);
    } catch (err) {
      setError(err.message || "Failed to create file");
    } finally {
      setCreating(null);
    }
  };

  const handleCreate = async (type) => {
    setCreating(type);
    setError("");
    try {
      const res = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create file");
      }
      const data = await res.json();
      const target =
        data.file.type === "canvas"
          ? `/canvas/${data.file.id}`
          : `/document/${data.file.id}`;
      setFiles((prev) => [data.file, ...prev]);
      router.push(target);
    } catch (err) {
      setError(err.message || "Failed to create file");
    } finally {
      setCreating(null);
    }
  };

  const handleDuplicate = async (file) => {
    setMenuId(null);
    setError("");
    try {
      const res = await fetch(`/api/files/${file.id}/duplicate`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to duplicate file");
      }
      const data = await res.json();
      const target =
        data.file.type === "canvas"
          ? `/canvas/${data.file.id}`
          : `/document/${data.file.id}`;
      setFiles((prev) => [data.file, ...prev]);
      router.push(target);
    } catch (err) {
      setError(err.message || "Failed to duplicate file");
    }
  };

  const handleDelete = async (file) => {
    setMenuId(null);
    setError("");
    try {
      const res = await fetch(`/api/files/${file.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete file");
      }
      setFiles((prev) => prev.filter((item) => item.id !== file.id));
    } catch (err) {
      setError(err.message || "Failed to delete file");
    }
  };

  const openRename = (file) => {
    setMenuId(null);
    setRenameTarget(file);
    setRenameValue(file.title);
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed) return;

    setError("");
    try {
      const res = await fetch(`/api/files/${renameTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to rename file");
      }
      const data = await res.json();
      setFiles((prev) =>
        prev.map((item) => (item.id === data.file.id ? data.file : item))
      );
      setRenameTarget(null);
    } catch (err) {
      setError(err.message || "Failed to rename file");
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/workspaces")
      .then((r) => (r.ok ? r.json() : { workspaces: [] }))
      .then((d) => {
        if (!active) return;
        const list = d.workspaces || [];
        const saved =
          typeof window !== "undefined"
            ? window.localStorage.getItem("draftboard:workspaceId")
            : null;
        const wsId =
          saved && list.some((w) => w.id === saved) ? saved : list[0]?.id || "";
        setActiveWorkspaceId(wsId);
        if (wsId) {
          fetch(`/api/folders?workspaceId=${wsId}`)
            .then((r) => (r.ok ? r.json() : { folders: [] }))
            .then((fd) => active && setFolders(fd.folders || []))
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const createFolder = async (e) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name || !activeWorkspaceId) return;
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId: activeWorkspaceId, name }),
    });
    if (res.ok) {
      const data = await res.json();
      setFolders((prev) => [...prev, data.folder]);
      setNewFolderName("");
    }
  };

  const togglePin = async (file) => {
    const nextPinned = !file.pinned;
    setFiles((prev) => {
      const updated = prev.map((f) =>
        f.id === file.id ? { ...f, pinned: nextPinned } : f
      );
      return updated.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
    });
    await fetch(`/api/files/${file.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: nextPinned }),
    });
  };

  const addTag = async (file, rawTag) => {
    const tag = String(rawTag || "").trim();
    if (!tag) return;
    const nextTags = [...new Set([...(file.tags || []), tag])];
    setFiles((prev) =>
      prev.map((f) => (f.id === file.id ? { ...f, tags: nextTags } : f))
    );
    setTagDrafts((prev) => ({ ...prev, [file.id]: "" }));
    await fetch(`/api/files/${file.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: nextTags }),
    });
  };

  const moveFileToFolder = async (fileId, folderId) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, folderId: folderId || null } : f))
    );
    await fetch(`/api/files/${fileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderId: folderId || null }),
    });
  };

  const allTags = [...new Set(files.flatMap((f) => f.tags || []))].sort();

  const normalizedQuery = search.trim().toLowerCase();
  const visibleFiles = files.filter((f) => {
    if (activeFolderId !== "all" && (f.folderId || "") !== activeFolderId) return false;
    if (activeTag !== "all" && !(f.tags || []).includes(activeTag)) return false;
    if (normalizedQuery && !f.title.toLowerCase().includes(normalizedQuery)) return false;
    return true;
  });

  const showCreateDoc = filterType === "all" || filterType === "document";
  const showCreateCanvas = filterType === "all" || filterType === "canvas";

  return (
    <div>
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-2xs transition hover:bg-surface-muted"
          >
            Templates
          </button>
          {showCreateDoc && (
            <button
              type="button"
              onClick={() => handleCreate("document")}
              disabled={creating !== null}
              className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-foreground/90 disabled:opacity-60"
            >
              <IconPlus className="h-4 w-4" />
              {creating === "document" ? "Creating..." : "New document"}
            </button>
          )}
          {showCreateCanvas && (
            <button
              type="button"
              onClick={() => handleCreate("canvas")}
              disabled={creating !== null}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-2xs transition hover:bg-surface-muted disabled:opacity-60"
            >
              <IconPlus className="h-4 w-4" />
              {creating === "canvas" ? "Creating..." : "New canvas"}
            </button>
          )}
        </div>
      </div>

      {/* Search + View Toggle Toolbar */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files..."
            aria-label="Search files"
            className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3.5 text-sm text-foreground outline-none transition placeholder:text-muted/70 focus:border-accent focus:ring-3 focus:ring-accent/15"
          />
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-muted">
            {visibleFiles.length} {visibleFiles.length === 1 ? "file" : "files"}
          </span>

          <div
            className="inline-flex rounded-xl border border-border bg-surface p-0.5"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                view === "grid"
                  ? "bg-foreground text-white"
                  : "text-muted hover:text-foreground"
              }`}
              aria-label="Grid view"
            >
              <IconGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                view === "list"
                  ? "bg-foreground text-white"
                  : "text-muted hover:text-foreground"
              }`}
              aria-label="List view"
            >
              <IconList className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        </div>
      </div>

      {/* Folders & Tags Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveFolderId("all")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              activeFolderId === "all"
                ? "border-foreground bg-foreground text-white"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            All files
          </button>
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => setActiveFolderId(folder.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                activeFolderId === folder.id
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface text-foreground hover:bg-surface-muted"
              }`}
            >
              {folder.name}
            </button>
          ))}
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag((prev) => (prev === tag ? "all" : tag))}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                activeTag === tag
                  ? "bg-amber-500 text-white"
                  : "bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>

        <form onSubmit={createFolder} className="flex items-center gap-1.5">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="New folder…"
            className="w-32 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            + Folder
          </button>
        </form>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded p-1 hover:bg-rose-100"
            aria-label="Dismiss error"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : visibleFiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
              {filterType === "canvas" ? (
                <IconCanvas className="h-5 w-5" />
              ) : (
                <IconDoc className="h-5 w-5" />
              )}
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              {normalizedQuery ? "No matching files" : "No files yet"}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              {normalizedQuery
                ? `No files matched "${search}". Try a different keyword.`
                : "Create your first blank document or canvas to get started."}
            </p>
            {!normalizedQuery && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-2xs transition hover:bg-surface-muted"
          >
            Templates
          </button>
          {showCreateDoc && (
                  <button
                    type="button"
                    onClick={() => handleCreate("document")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-white transition hover:bg-foreground/90"
                  >
                    <IconPlus className="h-4 w-4" />
                    Blank document
                  </button>
                )}
                {showCreateCanvas && (
                  <button
                    type="button"
                    onClick={() => handleCreate("canvas")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted"
                  >
                    <IconPlus className="h-4 w-4" />
                    Blank canvas
                  </button>
                )}
              </div>
            )}
          </div>
        ) : view === "grid" ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFiles.map((file) => {
              const isCanvas = file.type === "canvas";
              return (
                <div
                  key={file.id}
                  className="group relative overflow-visible rounded-2xl border border-border bg-surface transition hover:border-foreground/20 card-shadow"
                >
                  <Link
                    href={isCanvas ? `/canvas/${file.id}` : `/document/${file.id}`}
                    className="block overflow-hidden rounded-t-2xl"
                  >
                    <FileThumbnail type={file.type} preview={file.preview} />
                  </Link>

                  <div className="flex items-start justify-between gap-2 p-4">
                    <Link
                      href={isCanvas ? `/canvas/${file.id}` : `/document/${file.id}`}
                      className="min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                            isCanvas
                              ? "bg-amber-50 text-amber-700"
                              : "bg-accent-soft text-accent"
                          }`}
                        >
                          {isCanvas ? (
                            <IconCanvas className="h-3 w-3" />
                          ) : (
                            <IconDoc className="h-3 w-3" />
                          )}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-foreground hover:text-accent">
                          {file.title}
                        </h3>
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        Updated {formatRelativeDate(file.updatedAt)}
                      </p>
                      {(file.tags || []).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {(file.tags || []).map((t) => (
                            <span
                              key={t}
                              className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </Link>

                    <div className="relative flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePin(file);
                        }}
                        className={`rounded-lg p-1.5 text-xs transition ${
                          file.pinned
                            ? "text-amber-500 hover:bg-amber-50"
                            : "text-muted/50 hover:bg-surface-muted hover:text-foreground"
                        }`}
                        title={file.pinned ? "Unpin" : "Pin to top"}
                        aria-label={file.pinned ? "Unpin file" : "Pin file"}
                      >
                        {file.pinned ? "★" : "☆"}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(menuId === file.id ? null : file.id);
                        }}
                        className="rounded-lg p-1.5 text-muted transition hover:bg-surface-muted hover:text-foreground"
                        aria-label={`Actions for ${file.title}`}
                      >
                        <IconMore className="h-4 w-4" />
                      </button>

                      {menuId === file.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-9 z-20 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
                        >
                          <button
                            type="button"
                            onClick={() => openRename(file)}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-muted"
                          >
                            <IconEdit className="h-3.5 w-3.5 text-muted" />
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(file)}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-muted"
                          >
                            <IconCopy className="h-3.5 w-3.5 text-muted" />
                            Duplicate
                          </button>
                          {folders.length > 0 && (
                            <select
                              value={file.folderId || ""}
                              onChange={(e) => moveFileToFolder(file.id, e.target.value)}
                              className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-[11px]"
                            >
                              <option value="">No folder</option>
                              {folders.map((fo) => (
                                <option key={fo.id} value={fo.id}>
                                  {fo.name}
                                </option>
                              ))}
                            </select>
                          )}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              addTag(file, tagDrafts[file.id]);
                            }}
                            className="mt-1 flex gap-1"
                          >
                            <input
                              type="text"
                              value={tagDrafts[file.id] || ""}
                              onChange={(e) =>
                                setTagDrafts((prev) => ({
                                  ...prev,
                                  [file.id]: e.target.value,
                                }))
                              }
                              placeholder="+ tag…"
                              className="min-w-0 flex-1 rounded border border-border bg-background px-2 py-1 text-[11px]"
                            />
                            <button
                              type="submit"
                              className="rounded bg-foreground px-2 py-1 text-[10px] text-white"
                            >
                              Add
                            </button>
                          </form>
                          <div className="my-1 border-t border-border" />
                          <button
                            type="button"
                            onClick={() => handleDelete(file)}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-visible rounded-2xl border border-border bg-surface card-shadow">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted/60 text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Type</th>
                  <th className="hidden px-4 py-3 md:table-cell">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleFiles.map((file) => {
                  const isCanvas = file.type === "canvas";
                  return (
                    <tr
                      key={file.id}
                      className="transition hover:bg-background/70"
                    >
                      <td className="px-4 py-3.5">
                        <Link
                          href={isCanvas ? `/canvas/${file.id}` : `/document/${file.id}`}
                          className="flex items-center gap-2.5 group/link"
                        >
                          <span
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              isCanvas
                                ? "bg-amber-50 text-amber-700"
                                : "bg-accent-soft text-accent"
                            }`}
                          >
                            {isCanvas ? (
                              <IconCanvas className="h-3.5 w-3.5" />
                            ) : (
                              <IconDoc className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="font-medium text-foreground group-hover/link:text-accent">
                            {file.title}
                          </span>
                        </Link>
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs capitalize text-muted sm:table-cell">
                        {file.type}
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-muted md:table-cell">
                        {formatRelativeDate(file.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openRename(file)}
                            title="Rename"
                            className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
                          >
                            <IconEdit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(file)}
                            title="Duplicate"
                            className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
                          >
                            <IconCopy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(file)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600"
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Rename Modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setRenameTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 canvas-shadow"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Rename {renameTarget.type}
            </h2>
            <form onSubmit={handleRenameSubmit} className="mt-4 space-y-4">
              <input
                type="text"
                autoFocus
                required
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent focus:ring-3 focus:ring-accent/15"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-white hover:bg-foreground/90"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <TemplatesGalleryModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        showDocs={showCreateDoc}
        showCanvases={showCreateCanvas}
        onSelectTemplate={handleCreateFromTemplate}
      />
    </div>
  );
}
