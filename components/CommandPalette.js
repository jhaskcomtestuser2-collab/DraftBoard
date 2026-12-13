"use client";

import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CANVAS_TEMPLATES, DOC_TEMPLATES } from "../lib/templates";
import {
  IconCanvas,
  IconCheck,
  IconDoc,
  IconLayers,
  IconList,
  IconPlus,
  IconSearch,
} from "./Icons";

export default function CommandPalette() {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const inputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({
    files: [],
    projects: [],
    tasks: [],
    forms: [],
    workspaces: [],
  });

  // Global Ctrl/Cmd+K shortcut & custom trigger event
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("draftboard:open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("draftboard:open-command-palette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  // Debounced live search
  useEffect(() => {
    if (!open || !isSignedIn) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/search?q=${encodeURIComponent(query.trim())}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && data) setResults(data);
        })
        .catch(() => {})
        .finally(() => active && setLoading(false));
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isSignedIn, open, query]);

  const closeAndReset = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const createQuickFile = useCallback(
    async (type, title, content) => {
      closeAndReset();
      const res = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          ...(title ? { title } : {}),
          ...(content !== undefined ? { content } : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(
          data.file.type === "canvas"
            ? `/canvas/${data.file.id}`
            : `/document/${data.file.id}`
        );
      }
    },
    [closeAndReset, router]
  );

  const createQuickForm = useCallback(async () => {
    closeAndReset();
    const res = await fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled Form" }),
    });
    if (res.ok) {
      const data = await res.json();
      router.push(`/forms/${data.form.id}`);
    }
  }, [closeAndReset, router]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    // Quick Actions
    const actions = [
      {
        id: "act-doc",
        group: "Quick Actions",
        label: "New blank document",
        meta: "Create",
        icon: IconPlus,
        run: () => createQuickFile("document"),
      },
      {
        id: "act-canvas",
        group: "Quick Actions",
        label: "New blank canvas",
        meta: "Create",
        icon: IconPlus,
        run: () => createQuickFile("canvas"),
      },
      {
        id: "act-form",
        group: "Quick Actions",
        label: "New form / survey",
        meta: "Create",
        icon: IconPlus,
        run: () => createQuickForm(),
      },
      {
        id: "act-tasks",
        group: "Quick Actions",
        label: "Open Project Tracker (Tasks)",
        meta: "Go to",
        icon: IconCheck,
        run: () => {
          closeAndReset();
          router.push("/dashboard/tasks");
        },
      },
      {
        id: "act-ws",
        group: "Quick Actions",
        label: "Workspaces & Teams",
        meta: "Go to",
        icon: IconLayers,
        run: () => {
          closeAndReset();
          router.push("/dashboard/workspaces");
        },
      },
      {
        id: "act-dash",
        group: "Quick Actions",
        label: "Dashboard (Recent files)",
        meta: "Go to",
        icon: IconDoc,
        run: () => {
          closeAndReset();
          router.push("/dashboard");
        },
      },
    ];

    for (const a of actions) {
      if (!q || a.label.toLowerCase().includes(q)) list.push(a);
    }

    // Files (Docs & Canvases)
    for (const f of results.files || []) {
      list.push({
        id: `file-${f.id}`,
        group: "Documents & Canvases",
        label: f.title,
        meta: f.type === "canvas" ? "Canvas" : "Document",
        icon: f.type === "canvas" ? IconCanvas : IconDoc,
        run: () => {
          closeAndReset();
          router.push(f.type === "canvas" ? `/canvas/${f.id}` : `/document/${f.id}`);
        },
      });
    }

    // Projects
    for (const p of results.projects || []) {
      list.push({
        id: `proj-${p.id}`,
        group: "Projects",
        label: p.name,
        meta: "Project",
        icon: IconLayers,
        run: () => {
          closeAndReset();
          router.push("/dashboard/tasks");
        },
      });
    }

    // Tasks
    for (const t of results.tasks || []) {
      list.push({
        id: `task-${t.id}`,
        group: "Tasks",
        label: t.title,
        meta: t.status.replace("_", " "),
        icon: IconCheck,
        run: () => {
          closeAndReset();
          router.push("/dashboard/tasks");
        },
      });
    }

    // Forms
    for (const f of results.forms || []) {
      list.push({
        id: `form-${f.id}`,
        group: "Forms & Surveys",
        label: f.title,
        meta: "Form",
        icon: IconList,
        run: () => {
          closeAndReset();
          router.push(`/forms/${f.id}`);
        },
      });
    }

    // Workspaces
    for (const w of results.workspaces || []) {
      list.push({
        id: `ws-${w.id}`,
        group: "Switch Workspace",
        label: w.name,
        meta: w.kind,
        icon: IconLayers,
        run: () => {
          if (typeof window !== "undefined") {
            window.localStorage.setItem("draftboard:workspaceId", w.id);
          }
          closeAndReset();
          router.push("/dashboard");
        },
      });
    }

    // Matching Templates (top 6 when searching)
    if (q) {
      const matchedDocs = DOC_TEMPLATES.filter((t) =>
        t.name.toLowerCase().includes(q)
      ).slice(0, 3);
      for (const t of matchedDocs) {
        list.push({
          id: `tpl-d-${t.id}`,
          group: "Templates",
          label: t.name,
          meta: "Doc template",
          icon: IconDoc,
          run: () => createQuickFile("document", t.title, t.html),
        });
      }
      const matchedCanvases = CANVAS_TEMPLATES.filter((t) =>
        t.name.toLowerCase().includes(q)
      ).slice(0, 3);
      for (const t of matchedCanvases) {
        list.push({
          id: `tpl-c-${t.id}`,
          group: "Templates",
          label: t.name,
          meta: "Canvas template",
          icon: IconCanvas,
          run: () => createQuickFile("canvas", t.name, t.content),
        });
      }
    }

    return list;
  }, [closeAndReset, createQuickFile, createQuickForm, query, results, router]);

  const handleInputKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].run();
    }
  };

  if (!open) return null;

  // Group items while preserving order
  const groups = [];
  let currentGroup = null;
  items.forEach((item, flatIdx) => {
    if (!currentGroup || currentGroup.name !== item.group) {
      currentGroup = { name: item.group, items: [] };
      groups.push(currentGroup);
    }
    currentGroup.items.push({ ...item, flatIdx });
  });

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-foreground/40 px-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global Search & Command Palette"
      onClick={closeAndReset}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface canvas-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <IconSearch className="h-4 w-4 shrink-0 text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search docs, canvases, tasks, forms, templates, or run a command…"
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted/70"
          />
          <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[380px] overflow-y-auto p-2">
          {loading && (
            <p className="px-3 py-2 text-[11px] text-muted">Searching…</p>
          )}

          {groups.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted">
              No matching files, tasks, or commands.
            </p>
          ) : (
            groups.map((g) => (
              <div key={g.name} className="mb-2">
                <p className="px-2.5 pb-1 pt-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {g.name}
                </p>
                {g.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.flatIdx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(item.flatIdx)}
                      onClick={item.run}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? "bg-accent-soft text-accent"
                          : "text-foreground hover:bg-surface-muted/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        <span className="truncate font-medium">{item.label}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] capitalize opacity-60">
                        {item.meta}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-border bg-[#f8f7f4] px-4 py-2 font-mono text-[10px] text-muted">
          <span>↑↓ navigate · ↵ select</span>
          <span>Ctrl / ⌘ + K anywhere</span>
        </div>
      </div>
    </div>
  );
}
