"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCanvas, IconDoc, IconUsers } from "./Icons";

export default function SharedFilesClient() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/files?shared=true")
      .then((r) => r.json())
      .then((d) => active && setFiles(d.files || []))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        Shared with you
      </h1>
      <p className="mt-1 text-sm text-muted">
        Documents and canvases inside workspaces shared by other members.
      </p>

      <div className="mt-6">
        {loading ? (
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-surface" />
        ) : files.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
            <IconUsers className="mx-auto h-6 w-6 text-muted" />
            <p className="mt-3 text-sm font-medium text-foreground">
              Nothing shared yet
            </p>
            <p className="mt-1 text-xs text-muted">
              Accept a workspace invite link to see shared files here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {files.map((file) => {
              const href =
                file.type === "canvas"
                  ? `/canvas/${file.id}`
                  : `/document/${file.id}`;
              return (
                <Link
                  key={file.id}
                  href={href}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:border-foreground/20 card-shadow"
                >
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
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
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {file.title}
                    </p>
                    <p className="text-xs capitalize text-muted">{file.type}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
