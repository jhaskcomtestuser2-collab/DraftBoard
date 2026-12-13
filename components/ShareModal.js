"use client";

import { useEffect, useState } from "react";
import {
  IconCanvas,
  IconCheck,
  IconClose,
  IconCopy,
  IconDoc,
  IconLock,
  IconTrash,
} from "./Icons";

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-violet-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-cyan-600",
];

function getAvatarColor(email = "") {
  let hash = 0;
  for (let i = 0; i < email.length; i += 1) {
    hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function getInitials(email = "") {
  const local = String(email).split("@")[0] || "?";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return local.slice(0, 2).toUpperCase();
}

export default function ShareModal({
  open,
  onClose,
  fileId,
  title,
  type = "document",
}) {
  const [tab, setTab] = useState("share"); // share | publish
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [accessLevel, setAccessLevel] = useState("edit");
  const [sharedWith, setSharedWith] = useState([]);
  const [shareUrl, setShareUrl] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [copied, setCopied] = useState(false);
  const [pubCopied, setPubCopied] = useState(false);
  const [error, setError] = useState("");
  const [pubState, setPubState] = useState({
    isPublished: false,
    publishUrl: "",
    hasPassword: false,
    publishExpiresAt: "",
  });
  const [pubPassword, setPubPassword] = useState("");
  const [pubExpiry, setPubExpiry] = useState("");

  // Lock background scroll & close on Escape
  useEffect(() => {
    if (!open) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !fileId) return;
    let active = true;
    fetch(`/api/files/${fileId}/share`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok)
          throw new Error(data.error || "Unable to load share settings");
        return data;
      })
      .then((data) => {
        if (!active) return;
        setIsOwner(Boolean(data.isOwner));
        setAccessLevel(data.accessLevel || "edit");
        setSharedWith(data.sharedWith || []);
        setShareUrl(data.shareUrl || "");
        setError("");
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    fetch(`/api/files/${fileId}/publish`)
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => {
        if (active && p) {
          setPubState({
            isPublished: Boolean(p.isPublished),
            publishUrl: p.publishUrl || "",
            hasPassword: Boolean(p.hasPassword),
            publishExpiresAt: p.publishExpiresAt || "",
          });
          if (p.publishExpiresAt) {
            setPubExpiry(
              new Date(p.publishExpiresAt).toISOString().slice(0, 10),
            );
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, fileId]);

  const handleAddPerson = async (e) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    setError("");
    const res = await fetch(`/api/files/${fileId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: trimmed, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not share file");
      return;
    }
    setSharedWith(data.sharedWith || []);
    setEmail("");
  };

  const handleRoleChange = async (targetEmail, nextRole) => {
    const res = await fetch(`/api/files/${fileId}/share`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, role: nextRole }),
    });
    const data = await res.json();
    if (res.ok) setSharedWith(data.sharedWith || []);
  };

  const handleAccessLevelChange = async (nextLevel) => {
    setAccessLevel(nextLevel);
    await fetch(`/api/files/${fileId}/share`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessLevel: nextLevel }),
    });
  };

  const handleRemove = async (targetEmail) => {
    const res = await fetch(
      `/api/files/${fileId}/share?email=${encodeURIComponent(targetEmail)}`,
      { method: "DELETE" },
    );
    const data = await res.json();
    if (res.ok) setSharedWith(data.sharedWith || []);
  };

  const handlePublish = async () => {
    const res = await fetch(`/api/files/${fileId}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        password: pubPassword,
        expiresAt: pubExpiry,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setPubState({
        isPublished: true,
        publishUrl: d.publishUrl,
        hasPassword: Boolean(d.hasPassword),
        publishExpiresAt: d.publishExpiresAt || "",
      });
      setPubPassword("");
    }
  };

  const handleUnpublish = async () => {
    const res = await fetch(`/api/files/${fileId}/publish`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPubState((prev) => ({ ...prev, isPublished: false }));
    }
  };

  const copyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const copyPublishLink = () => {
    if (!pubState.publishUrl) return;
    navigator.clipboard?.writeText(pubState.publishUrl);
    setPubCopied(true);
    setTimeout(() => setPubCopied(false), 1800);
  };

  if (!open) return null;

  const isCanvas = type === "canvas";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-none bg-foreground/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${isCanvas ? "canvas" : "document"}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-border bg-surface/95 px-5 pt-5 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  isCanvas
                    ? "border-amber-500/20 bg-amber-500/10 text-amber-600"
                    : "border-blue-500/20 bg-blue-500/10 text-blue-600"
                }`}
              >
                {isCanvas ? (
                  <IconCanvas className="h-5 w-5" />
                ) : (
                  <IconDoc className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Share {isCanvas ? "canvas" : "document"}
                </h2>
                <p className="mt-0.5 truncate text-xs text-muted">{title}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              aria-label="Close share dialog"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>

          {/* Segmented Tabs */}
          {isOwner && (
            <div className="mt-4 inline-flex rounded-xl border border-border bg-surface-muted/60 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab("share")}
                className={`rounded-lg px-3.5 py-1.5 font-medium transition-all ${
                  tab === "share"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                People & access
              </button>
              <button
                type="button"
                onClick={() => setTab("publish")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-medium transition-all ${
                  tab === "publish"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                <span>Publish to web</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    pubState.isPublished ? "bg-emerald-500" : "bg-muted/40"
                  }`}
                />
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {error && (
            <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3 py-2">
              <div className="h-10 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-14 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-12 animate-pulse rounded-xl bg-surface-muted" />
            </div>
          ) : tab === "share" || !isOwner ? (
            <div className="space-y-5">
              {/* Invite form */}
              {isOwner && (
                <form
                  onSubmit={handleAddPerson}
                  className="flex items-center gap-2"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Invite teammate by email..."
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted outline-none transition-colors focus:border-accent"
                  />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    aria-label="Invite role"
                    className="rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-medium capitalize text-foreground outline-none"
                  >
                    <option value="editor">Editor</option>
                    <option value="commenter">Commenter</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-foreground px-3.5 py-2 text-xs font-medium text-surface transition-opacity hover:opacity-90"
                  >
                    Invite
                  </button>
                </form>
              )}

              {/* People with access */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    People with access
                  </span>
                  <span className="text-[10px] text-muted">
                    {sharedWith.length}{" "}
                    {sharedWith.length === 1 ? "person" : "people"}
                  </span>
                </div>
                {sharedWith.length === 0 ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-border bg-background/60 px-3.5 py-3 text-xs text-muted">
                    <IconLock className="h-4 w-4 shrink-0" />
                    <span>
                      Only you (and your workspace members) can access this{" "}
                      {type}.
                    </span>
                  </div>
                ) : (
                  <ul className="space-y-1.5">
                    {sharedWith.map((person) => (
                      <li
                        key={person.email}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs transition-colors hover:border-border"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${getAvatarColor(
                              person.email,
                            )}`}
                          >
                            {getInitials(person.email)}
                          </span>
                          <span className="truncate font-medium text-foreground">
                            {person.email}
                          </span>
                        </div>
                        {isOwner ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <select
                              value={person.role}
                              onChange={(e) =>
                                handleRoleChange(person.email, e.target.value)
                              }
                              aria-label={`Role for ${person.email}`}
                              className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium capitalize text-foreground outline-none"
                            >
                              <option value="editor">Editor</option>
                              <option value="commenter">Commenter</option>
                              <option value="viewer">Viewer</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleRemove(person.email)}
                              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Remove access"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[10px] font-medium capitalize text-muted">
                            {person.role}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* General access */}
              {isOwner && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      Default access
                    </p>
                    <p className="text-[11px] text-muted">
                      Permission level for workspace collaborators
                    </p>
                  </div>
                  <select
                    value={accessLevel}
                    onChange={(e) => handleAccessLevelChange(e.target.value)}
                    aria-label="Default access level"
                    className="shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground outline-none"
                  >
                    <option value="edit">Can edit</option>
                    <option value="comment">Can comment</option>
                    <option value="view">Can view</option>
                  </select>
                </div>
              )}
            </div>
          ) : (
            /* Publish to Web Tab */
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-border/80 bg-background/60 px-3.5 py-3">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Public read-only link
                  </p>
                  <p className="text-[11px] text-muted">
                    Share a clean web view with anyone on the internet
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    pubState.isPublished
                      ? "bg-emerald-500/10 text-emerald-700"
                      : "bg-surface-muted text-muted"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      pubState.isPublished ? "bg-emerald-500" : "bg-muted/50"
                    }`}
                  />
                  {pubState.isPublished ? "Live" : "Private"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-[11px]">
                  <span className="font-medium text-muted">
                    Password protection (optional)
                  </span>
                  <input
                    type="password"
                    value={pubPassword}
                    onChange={(e) => setPubPassword(e.target.value)}
                    placeholder={
                      pubState.hasPassword
                        ? "Change password..."
                        : "Add password..."
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
                  />
                </label>
                <label className="space-y-1 text-[11px]">
                  <span className="font-medium text-muted">
                    Expiry date (optional)
                  </span>
                  <input
                    type="date"
                    value={pubExpiry}
                    onChange={(e) => setPubExpiry(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePublish}
                  className="flex-1 rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-surface transition-opacity hover:opacity-90"
                >
                  {pubState.isPublished
                    ? "Update public settings"
                    : "Publish to web"}
                </button>
                {pubState.isPublished && (
                  <button
                    type="button"
                    onClick={handleUnpublish}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100"
                  >
                    Unpublish
                  </button>
                )}
              </div>

              {pubState.isPublished && pubState.publishUrl && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent-soft/40 px-3 py-2">
                  <span className="truncate font-mono text-[11px] text-accent">
                    {pubState.publishUrl}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={copyPublishLink}
                      className="rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-surface-muted"
                    >
                      {pubCopied ? "Copied" : "Copy"}
                    </button>
                    <a
                      href={pubState.publishUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-white hover:bg-accent-hover"
                    >
                      Open ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Direct Link */}
        <div className="flex items-center gap-2 border-t border-border bg-surface-muted/30 px-5 py-3.5">
          <div className="min-w-0 flex-1 truncate rounded-xl border border-border bg-background px-3 py-2 font-mono text-[11px] text-muted">
            {shareUrl}
          </div>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-accent-hover"
          >
            {copied ? (
              <>
                <IconCheck className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <IconCopy className="h-3.5 w-3.5" />
                Copy link
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
