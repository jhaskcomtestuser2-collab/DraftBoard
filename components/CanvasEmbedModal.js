"use client";

import { useState } from "react";
import { parseEmbedUrl } from "../lib/embedUrl";
import { IconClose } from "./Icons";

export default function CanvasEmbedModal({ open, onClose, onEmbed }) {
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = parseEmbedUrl(url);
    if (!parsed) {
      setError("Please enter a valid YouTube, Vimeo, Loom, Figma, or HTTPS URL.");
      return;
    }
    onEmbed({
      provider: parsed.provider,
      embedUrl: parsed.embedUrl,
      width: parsed.width,
      height: parsed.height,
      label: label.trim() || `${parsed.provider} Embed`,
    });
    setUrl("");
    setLabel("");
    setError("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none bg-foreground/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Embed video or Figma
            </h2>
            <p className="text-[11px] text-muted">
              Supports YouTube, Vimeo, Loom, Figma, and any HTTPS link
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:bg-surface-muted"
            aria-label="Close embed modal"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-muted">
              URL
            </label>
            <input
              type="text"
              autoFocus
              required
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError("");
              }}
              placeholder="https://www.youtube.com/watch?v=... or https://www.figma.com/file/..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-muted">
              Label (optional)
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Product demo, Figma mockups..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-surface hover:opacity-90"
            >
              Add to canvas
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
