"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { IconCheck, IconClose, IconMessage, IconUsers } from "./Icons";

function renderWithMentions(text) {
  const parts = String(text || "").split(/(@[a-zA-Z0-9._-]+)/g);
  return parts.map((part, idx) =>
    part.startsWith("@") ? (
      <span key={idx} className="rounded bg-accent-soft px-1 font-medium text-accent">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export default function CollabPanel({
  open,
  onClose,
  resourceId,
  resourceType = "document",
  anchor = "",
  viewport = null,
  onFollowViewport,
}) {
  const { user } = useUser();
  const [comments, setComments] = useState([]);
  const [presence, setPresence] = useState([]);
  const [followingId, setFollowingId] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [connectionState, setConnectionState] = useState("live"); // live | offline | reconnecting

  const viewportRef = useRef(viewport);
  const followRef = useRef(onFollowViewport);
  const followingIdRef = useRef(followingId);
  const userNameRef = useRef("Member");

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);
  useEffect(() => {
    followRef.current = onFollowViewport;
  }, [onFollowViewport]);
  useEffect(() => {
    followingIdRef.current = followingId;
  }, [followingId]);
  useEffect(() => {
    userNameRef.current =
      user?.firstName ||
      user?.username ||
      user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
      "Member";
  }, [user]);

  // Browser online/offline recovery
  useEffect(() => {
    const onOnline = () => {
      setConnectionState("reconnecting");
      setTimeout(() => setConnectionState("live"), 800);
    };
    const onOffline = () => setConnectionState("offline");

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Load comments
  useEffect(() => {
    if (!open || !resourceId) return;
    let active = true;
    fetch(`/api/comments?resourceId=${resourceId}`)
      .then((r) => (r.ok ? r.json() : { comments: [] }))
      .then((data) => {
        if (active) setComments(data.comments || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, resourceId]);

  // Live presence heartbeat — only runs when panel is open, every 10s, using refs
  // so panning/zooming NEVER triggers extra API requests.
  useEffect(() => {
    if (!open || !resourceId) return;
    let active = true;

    const ping = () => {
      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId,
          name: userNameRef.current,
          viewport: viewportRef.current,
        }),
      })
        .then((r) => (r.ok ? r.json() : { users: [] }))
        .then((data) => {
          if (!active) return;
          const users = data.users || [];
          setPresence(users);
          setConnectionState("live");
          if (followingIdRef.current && followRef.current) {
            const target = users.find((u) => u.userId === followingIdRef.current);
            if (target?.viewport) followRef.current(target.viewport);
          }
        })
        .catch(() => {
          if (active) setConnectionState("offline");
        });
    };

    ping();
    const timer = setInterval(ping, 10_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open, resourceId]);

  const postComment = async (e) => {
    e.preventDefault();
    const text = newComment.trim();
    if (!text) return;
    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resourceId,
        resourceType,
        anchor,
        body: text,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments((prev) => [data.comment, ...prev]);
      setNewComment("");
    }
  };

  const toggleResolve = async (comment) => {
    const res = await fetch(`/api/comments/${comment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolved: !comment.resolved }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments((prev) =>
        prev.map((c) =>
          c.id === comment.id ? { ...c, resolved: data.comment.resolved } : c
        )
      );
    }
  };

  const postReply = async (e, commentId) => {
    e.preventDefault();
    const text = (replyDrafts[commentId] || "").trim();
    if (!text) return;
    const res = await fetch(`/api/comments/${commentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ replyBody: text }),
    });
    if (res.ok) {
      const data = await res.json();
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? { ...c, replies: data.comment.replies } : c
        )
      );
      setReplyDrafts((prev) => ({ ...prev, [commentId]: "" }));
    }
  };

  if (!open) return null;

  return (
    <aside className="fixed right-0 top-14 bottom-0 z-40 flex w-full max-w-sm flex-col border-l border-border bg-surface shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <IconMessage className="h-4 w-4 text-accent" />
          Collaboration
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
              connectionState === "live"
                ? "bg-emerald-50 text-emerald-700"
                : connectionState === "reconnecting"
                  ? "bg-amber-50 text-amber-700"
                  : "bg-rose-50 text-rose-700"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {connectionState === "live"
              ? "Live"
              : connectionState === "reconnecting"
                ? "Syncing…"
                : "Offline"}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:bg-surface-muted hover:text-foreground"
            aria-label="Close collaboration panel"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Presence Strip */}
      <div className="border-b border-border bg-background/70 px-4 py-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
          <IconUsers className="h-3.5 w-3.5" />
          Presence ({presence.length})
        </div>
        <div className="space-y-1.5">
          {presence.map((u) => (
            <div
              key={u.userId}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                  style={{ backgroundColor: u.color || "#2f55ff" }}
                >
                  {(u.name || "M")[0].toUpperCase()}
                </span>
                <span className="font-medium text-foreground">{u.name}</span>
                <span className="capitalize text-[10px] text-muted">
                  {u.status}
                </span>
              </div>

              {onFollowViewport && (
                <button
                  type="button"
                  onClick={() =>
                    setFollowingId((prev) =>
                      prev === u.userId ? null : u.userId
                    )
                  }
                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                    followingId === u.userId
                      ? "bg-accent text-white"
                      : "border border-border bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  {followingId === u.userId ? "Following" : "Follow"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* New Comment Form */}
      <form onSubmit={postComment} className="border-b border-border p-4">
        {anchor && (
          <div className="mb-2 truncate rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] text-amber-800">
            Attached to: &ldquo;{anchor}&rdquo;
          </div>
        )}
        <textarea
          rows={2}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment… use @name to mention"
          className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
          >
            Comment
          </button>
        </div>
      </form>

      {/* Threaded Comments List */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {comments.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            No comments yet. Start a discussion above!
          </p>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              className={`rounded-xl border border-border bg-background p-3 ${
                c.resolved ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  {c.authorName}
                </span>
                <button
                  type="button"
                  onClick={() => toggleResolve(c)}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    c.resolved
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  <IconCheck className="h-3 w-3" />
                  {c.resolved ? "Resolved" : "Resolve"}
                </button>
              </div>

              {c.anchor && (
                <div className="mt-1 truncate rounded bg-amber-50/70 px-2 py-0.5 text-[10px] text-amber-800">
                  {c.anchor}
                </div>
              )}

              <p className="mt-1.5 text-xs leading-relaxed text-foreground">
                {renderWithMentions(c.body)}
              </p>

              {/* Replies */}
              {(c.replies || []).length > 0 && (
                <div className="mt-2.5 space-y-1.5 border-l-2 border-border pl-2.5">
                  {c.replies.map((r) => (
                    <div key={r.id} className="text-[11px]">
                      <span className="font-semibold text-foreground">
                        {r.authorName}:{" "}
                      </span>
                      <span className="text-muted">
                        {renderWithMentions(r.body)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => postReply(e, c.id)}
                className="mt-2.5 flex gap-1.5"
              >
                <input
                  type="text"
                  value={replyDrafts[c.id] || ""}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                  placeholder="Reply…"
                  className="flex-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium hover:bg-surface-muted"
                >
                  Send
                </button>
              </form>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
