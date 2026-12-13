"use client";

import { useState } from "react";

const INITIAL_COMMENTS = [
  {
    id: 1,
    author: "Maya Lin",
    role: "Editor",
    text: "Keep the A4 print margins at 22mm so PDFs match the editor view.",
    resolved: false,
  },
  {
    id: 2,
    author: "Sam Patel",
    role: "Reviewer",
    text: "Verified the share modal on both /document and /canvas routes.",
    resolved: true,
  },
];

export default function CollabShowcase() {
  const [comments, setComments] = useState(INITIAL_COMMENTS);
  const [draft, setDraft] = useState("");

  const addComment = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setComments((prev) => [
      { id: Date.now(), author: "You", role: "Owner", text, resolved: false },
      ...prev,
    ]);
    setDraft("");
  };

  return (
    <section
      id="collab-showcase"
      className="scroll-mt-16 border-b border-border bg-surface py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 lg:pt-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              03 · Collaboration
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-foreground">
              Share exact access, down to the file.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.65] text-muted">
              Invite teammates into personal or organizational workspaces,
              assign owner/admin/editor/viewer roles, and resolve threaded
              comments with @mentions.
            </p>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
                <span className="text-xs font-medium text-foreground">
                  Discussion thread
                </span>
                <span className="font-mono text-[11px] text-muted">
                  {comments.filter((c) => !c.resolved).length} open
                </span>
              </div>

              <div className="divide-y divide-border">
                {comments.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-start justify-between gap-4 px-5 py-4 ${
                      c.resolved ? "opacity-55" : "bg-surface"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-foreground">
                          {c.author}
                        </span>
                        <span className="font-mono text-[10px] text-muted">
                          {c.role}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-foreground/90">{c.text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setComments((prev) =>
                          prev.map((item) =>
                            item.id === c.id
                              ? { ...item, resolved: !item.resolved }
                              : item
                          )
                        )
                      }
                      className="shrink-0 rounded border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted hover:text-foreground"
                    >
                      {c.resolved ? "Reopen" : "Resolve"}
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={addComment}
                className="flex gap-2 border-t border-border bg-[#f8f7f4] p-3"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a comment or @mention…"
                  className="flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="rounded-md bg-foreground px-4 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
                >
                  Post
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
