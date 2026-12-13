"use client";

import { useEffect, useState } from "react";
import { IconClose, IconHistory } from "./Icons";

export default function VersionHistoryDrawer({
  open,
  onClose,
  fileId,
  currentContentLength = 0,
  onRestored,
}) {
  const [versions, setVersions] = useState([]);
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !fileId) return;
    let active = true;
    fetch(`/api/files/${fileId}/versions`)
      .then((r) => (r.ok ? r.json() : { versions: [] }))
      .then((d) => active && setVersions(d.versions || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, fileId]);

  const saveSnapshot = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/files/${fileId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim() || "Named snapshot" }),
      });
      if (res.ok) {
        const data = await res.json();
        setVersions((prev) => [data.version, ...prev]);
        setLabel("");
      }
    } finally {
      setSaving(false);
    }
  };

  const restore = async (versionId) => {
    const res = await fetch(`/api/files/${fileId}/versions/${versionId}/restore`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      onRestored?.(data.file);
      onClose();
    }
  };

  if (!open) return null;

  return (
    <aside className="no-print fixed bottom-0 right-0 top-14 z-40 flex w-full max-w-xs flex-col border-l border-border bg-surface shadow-xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <IconHistory className="h-4 w-4 text-accent" />
          Version history
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-muted hover:bg-surface-muted"
          aria-label="Close version history"
        >
          <IconClose className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={saveSnapshot} className="border-b border-border p-4">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Snapshot label (e.g. Before review)"
          className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={saving}
          className="mt-2 w-full rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white hover:bg-foreground/90 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save snapshot"}
        </button>
      </form>

      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {versions.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            No snapshots yet. Save a version before major edits.
          </p>
        ) : (
          versions.map((v) => {
            const delta = currentContentLength - (v.contentLength || 0);
            return (
              <div
                key={v.id}
                className="rounded-xl border border-border bg-background p-3"
              >
                <p className="text-xs font-semibold text-foreground">{v.label}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {v.authorName} · {new Date(v.createdAt).toLocaleString()}
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted">
                  {delta === 0
                    ? "Same size as current"
                    : delta > 0
                      ? `+${delta} chars since snapshot`
                      : `${delta} chars since snapshot`}
                </p>
                <button
                  type="button"
                  onClick={() => restore(v.id)}
                  className="mt-2 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-surface-muted"
                >
                  Restore
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
