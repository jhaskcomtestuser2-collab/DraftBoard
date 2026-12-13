"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { BrandMark, IconCheck, IconDoc } from "./Icons";

function countWords(text) {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export default function DocumentEditorClient({ fileId }) {
  const editorRef = useRef(null);
  const saveTimerRef = useRef(null);
  const hydratedRef = useRef(false);

  const [title, setTitle] = useState("Untitled Document");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved"); // saved | saving | error
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const persist = useCallback(
    async (nextTitle, nextContent) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/files/${fileId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: nextTitle.trim() || "Untitled Document",
            content: nextContent,
          }),
        });
        if (!res.ok) {
          throw new Error("Save failed");
        }
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [fileId]
  );

  const scheduleSave = useCallback(
    (nextTitle, nextContent) => {
      setSaveState("saving");
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        persist(nextTitle, nextContent);
      }, 700);
    },
    [persist]
  );

  useEffect(() => {
    let active = true;

    fetch(`/api/files/${fileId}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Document not found");
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const file = data.file;
        setTitle(file.title || "Untitled Document");
        const initialHtml = typeof file.content === "string" ? file.content : "";
        if (editorRef.current) {
          editorRef.current.innerHTML = initialHtml;
          const plain = editorRef.current.innerText || "";
          setWordCount(countWords(plain));
          setCharCount(plain.trim().length);
        }
        hydratedRef.current = true;
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Unable to load document");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [fileId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        persist(title, editorRef.current?.innerHTML || "");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [persist, title]);

  const handleEditorInput = () => {
    if (!hydratedRef.current || !editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const plain = editorRef.current.innerText || "";
    setWordCount(countWords(plain));
    setCharCount(plain.trim().length);
    scheduleSave(title, html);
  };

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    if (hydratedRef.current) {
      scheduleSave(nextTitle, editorRef.current?.innerHTML || "");
    }
  };

  const runCommand = (cmd, value = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    handleEditorInput();
  };

  const exportMarkdown = () => {
    const text = editorRef.current?.innerText || "";
    const content = `# ${title.trim() || "Untitled Document"}\n\n${text}`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(title.trim() || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error && !loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <IconDoc className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">{error}</h1>
        <p className="mt-1 text-sm text-muted">
          The document may have been deleted or you don&apos;t have access.
        </p>
        <Link
          href="/dashboard/documents"
          className="mt-6 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-white hover:bg-foreground/90"
        >
          Back to Documents
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href="/dashboard/documents"
              className="flex shrink-0 items-center gap-2 rounded-lg p-1 text-foreground transition hover:bg-surface-muted"
              title="Back to Documents"
            >
              <BrandMark className="h-6 w-6" />
            </Link>
            <span className="hidden text-xs text-muted sm:inline">/</span>
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              aria-label="Document title"
              className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm font-semibold text-foreground outline-none transition hover:bg-surface-muted/70 focus:bg-background focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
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
              {saveState === "saving"
                ? "Saving…"
                : saveState === "error"
                  ? "Save failed"
                  : "Saved"}
            </span>

            <button
              type="button"
              onClick={exportMarkdown}
              className="hidden rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted md:inline-flex"
            >
              Export .md
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted sm:inline-flex"
            >
              Print / PDF
            </button>

            <Suspense fallback={<div className="h-7 w-7 rounded-full bg-surface-muted" />}>
              <UserButton />
            </Suspense>
          </div>
        </div>

        {/* Formatting Toolbar */}
        <div className="border-t border-border bg-background/80 px-4 py-1.5 sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                title="Undo"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("undo")}
                className="rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
              >
                ↶
              </button>
              <button
                type="button"
                title="Redo"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("redo")}
                className="rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
              >
                ↷
              </button>

              <span className="mx-1 h-4 w-px bg-border" />

              {[
                { label: "P", title: "Paragraph", tag: "P" },
                { label: "H1", title: "Heading 1", tag: "H1" },
                { label: "H2", title: "Heading 2", tag: "H2" },
                { label: "H3", title: "Heading 3", tag: "H3" },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  title={b.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runCommand("formatBlock", b.tag)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-foreground hover:bg-surface-muted"
                >
                  {b.label}
                </button>
              ))}

              <span className="mx-1 h-4 w-px bg-border" />

              {[
                { label: "B", title: "Bold", cmd: "bold", cls: "font-bold" },
                { label: "I", title: "Italic", cmd: "italic", cls: "italic font-serif" },
                { label: "U", title: "Underline", cmd: "underline", cls: "underline" },
                { label: "S", title: "Strikethrough", cmd: "strikeThrough", cls: "line-through" },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  title={b.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => runCommand(b.cmd)}
                  className={`rounded-md px-2 py-1 text-xs text-foreground hover:bg-surface-muted ${b.cls}`}
                >
                  {b.label}
                </button>
              ))}

              <span className="mx-1 h-4 w-px bg-border" />

              <button
                type="button"
                title="Bullet list"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("insertUnorderedList")}
                className="rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
              >
                • List
              </button>
              <button
                type="button"
                title="Numbered list"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("insertOrderedList")}
                className="rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
              >
                1. List
              </button>
              <button
                type="button"
                title="Quote block"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("formatBlock", "BLOCKQUOTE")}
                className="rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
              >
                Quote
              </button>

              <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" />

              <button
                type="button"
                title="Align left"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("justifyLeft")}
                className="hidden rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-muted hover:text-foreground sm:inline-flex"
              >
                Left
              </button>
              <button
                type="button"
                title="Align center"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("justifyCenter")}
                className="hidden rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-muted hover:text-foreground sm:inline-flex"
              >
                Center
              </button>
              <button
                type="button"
                title="Align right"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runCommand("justifyRight")}
                className="hidden rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-muted hover:text-foreground sm:inline-flex"
              >
                Right
              </button>
            </div>

            <div className="hidden font-mono text-[11px] text-muted md:block">
              {wordCount} words · {charCount} chars
            </div>
          </div>
        </div>
      </header>

      {/* Paper Editing Surface */}
      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto min-h-[760px] max-w-[820px] rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-14">
          {loading ? (
            <div className="space-y-4">
              <div className="h-8 w-1/2 animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
            </div>
          ) : null}

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleEditorInput}
            data-placeholder="Start writing your document…"
            className={`doc-paper min-h-[640px] text-[15px] text-foreground outline-none ${
              loading ? "hidden" : "block"
            }`}
          />
        </div>
      </main>
    </div>
  );
}
