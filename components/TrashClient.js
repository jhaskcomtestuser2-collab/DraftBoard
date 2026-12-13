"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCanvas, IconDoc, IconTrash } from "./Icons";

export default function TrashClient() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/files?trashed=true")
      .then((r) => r.json())
      .then((d) => active && setFiles(d.files || []))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const restore = async (id) => {
    const res = await fetch(`/api/files/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restore: true }),
    });
    if (res.ok) setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const deleteForever = async (id) => {
    const res = await fetch(`/api/files/${id}?permanent=true`, {
      method: "DELETE",
    });
    if (res.ok) setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const emptyTrash = async () => {
    if (!files.length) return;
    if (!window.confirm(`Permanently delete all ${files.length} item(s) in Trash?`)) return;
    const res = await fetch("/api/files/empty-trash", { method: "DELETE" });
    if (res.ok) setFiles([]);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Trash
          </h1>
          <p className="mt-1 text-sm text-muted">
            Restore deleted documents and canvases or remove them permanently.
          </p>
        </div>

        {files.length > 0 && (
          <button
            type="button"
            onClick={emptyTrash}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-rose-700"
          >
            <IconTrash className="h-3.5 w-3.5" />
            Empty Trash ({files.length})
          </button>
        )}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-surface" />
        ) : files.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
            <IconTrash className="mx-auto h-6 w-6 text-muted" />
            <p className="mt-3 text-sm font-medium text-foreground">
              Trash is empty
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block text-xs font-medium text-accent hover:underline"
            >
              Back to recent files
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface card-shadow">
            <ul className="divide-y divide-border">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        file.type === "canvas"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-accent-soft text-accent"
                      }`}
                    >
                      {file.type === "canvas" ? (
                        <IconCanvas className="h-4 w-4" />
                      ) : (
                        <IconDoc className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {file.title}
                      </p>
                      <p className="text-[11px] capitalize text-muted">
                        {file.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => restore(file.id)}
                      className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteForever(file.id)}
                      className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-100"
                    >
                      Delete forever
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
