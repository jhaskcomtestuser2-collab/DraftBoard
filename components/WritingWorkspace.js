"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { IconCanvas, IconClose, IconDoc, IconPlus } from "./Icons";
import "./writingWorkspace.css";

const DocumentEditor = lazy(() => import("./WordEditorClient"));
const CanvasEditor = lazy(() => import("./InfiniteCanvasEditor"));

function FilePicker({ type, select, close }) {
  const dialog = useRef(null);
  const [files, setFiles] = useState(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const Icon = type === "document" ? IconDoc : IconCanvas;
  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    const controller = new AbortController();
    fetch("/api/files?type=" + type, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        setFiles(data.files.filter((file) => file.type === type));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load your files. Close and try again.");
      });
    return () => {
      controller.abort();
      modal.close();
    };
  }, [type]);

  async function create() {
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!res.ok) throw new Error();
      const { file } = await res.json();
      select(file.id);
    } catch {
      setError("Could not create the " + type + ". Please try again.");
      setCreating(false);
    }
  }

  const results = files?.filter((file) => file.title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <dialog
      ref={dialog}
      className="writing-picker"
      aria-labelledby="picker-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!creating) close();
      }}
    >
      <div>
        <h2 id="picker-title">Open a {type} alongside</h2>
        <button aria-label="Close file picker" disabled={creating} onClick={close}>
          <IconClose />
        </button>
      </div>
      <input
        type="search"
        aria-label={type === "canvas" ? "Search canvases" : "Search documents"}
        placeholder={type === "canvas" ? "Search canvases" : "Search documents"}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button className="writing-new" disabled={creating} onClick={create}>
        <IconPlus />
        {creating ? "Creating…" : "New " + type}
      </button>
      {error && <p role="alert">{error}</p>}
      {!files && !error && <p>Loading files…</p>}
      {results?.length === 0 && <p>{query ? "No matching files." : "No existing files yet."}</p>}
      {results?.map((file) => (
        <button key={file.id} disabled={creating} onClick={() => select(file.id)}>
          <Icon />
          <span>{file.title}</span>
          <small>{new Date(file.updatedAt).toLocaleDateString()}</small>
        </button>
      ))}
    </dialog>
  );
}

export default function WritingWorkspace({ primary, id, initialCompanion }) {
  const other = primary === "canvas" ? "document" : "canvas";
  const [companion, setCompanion] = useState(initialCompanion || null);
  const [picker, setPicker] = useState(false);
  const [ratio, setRatio] = useState(50);
  const [active, setActive] = useState(primary);
  const [save, setSave] = useState("saved");
  const root = useRef(null);
  const doc = useRef(null);
  const board = useRef(null);
  const split = Boolean(companion);
  const busy = save !== "saved";
  function select(next) {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set(other, next);
    else url.searchParams.delete(other);
    window.history.replaceState(null, "", url);
    setCompanion(next);
    setActive(next ? other : primary);
    setPicker(false);
  }
  function resize(value) {
    const min = Math.min(50, 39000 / root.current.clientWidth);
    setRatio(Math.max(min, Math.min(100 - min, value)));
  }
  function pane(type) {
    const fileId = type === primary ? id : companion;
    if (!fileId) return null;
    const props = {
      split,
      active: !picker && (!split || active === type),
      onSplit: () => setPicker(true),
      onSaveStatus: type === other ? setSave : undefined,
    };
    return (
      <section
        key={fileId}
        aria-label={type === "canvas" ? "Canvas pane" : "Document pane"}
        className={"writing-" + type}
        data-active={active === type}
        onPointerDownCapture={() => setActive(type)}
        onFocusCapture={() => setActive(type)}
      >
        <Suspense fallback={<p className="p-4 text-sm">Opening {type}…</p>}>
          {type === "document" ? (
            <DocumentEditor
              {...props}
              documentId={fileId}
              ref={doc}
              onNote={(text) => {
                if (!board.current?.addNote(text)) {
                  window.alert("Wait for the canvas to load before copying text.");
                } else if (window.matchMedia("(max-width: 800px)").matches) {
                  setActive("canvas");
                }
              }}
            />
          ) : (
            <CanvasEditor
              {...props}
              canvasId={fileId}
              ref={board}
              onWrite={(text) => {
                if (doc.current?.insertText(text)) setActive("document");
                else window.alert("Wait for the document to load before copying text.");
              }}
            />
          )}
        </Suspense>
      </section>
    );
  }
  return (
    <div
      className="writing-workspace"
      data-split={split}
      ref={root}
      style={{ "--writing-width": ratio + "%" }}
    >
      {split && (
        <div className="writing-top no-print">
          <div className="writing-modes">
            <button aria-pressed={active === "document"} onClick={() => setActive("document")}>
              <IconDoc />
              Document
            </button>
            <button aria-pressed={active === "canvas"} onClick={() => setActive("canvas")}>
              <IconCanvas />
              Canvas
            </button>
          </div>
          <span className="writing-label">
            <IconDoc />
            Document <span>+</span> <IconCanvas />
            Infinite canvas
          </span>
          <div className="writing-actions">
            {busy && save !== "saving" && (
              <button onClick={() => (other === "canvas" ? board : doc).current?.retrySave()}>
                Retry save
              </button>
            )}
            <button aria-label={"Switch " + other} disabled={busy} onClick={() => setPicker(true)}>
              Switch <span>{other}</span>
            </button>
            <button
              disabled={busy}
              aria-label="Close split view"
              title="Close split view"
              onClick={() => select(null)}
            >
              <IconClose />
            </button>
          </div>
        </div>
      )}
      <div className="writing-panes">
        {pane("document")}
        {split && (
          <div
            className="writing-divider no-print"
            role="separator"
            aria-label="Resize panes"
            aria-orientation="vertical"
            aria-valuenow={Math.round(ratio)}
            tabIndex={0}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(
                  ((e.clientX - root.current.getBoundingClientRect().left) * 100) /
                    root.current.clientWidth,
                );
            }}
            onDoubleClick={() => setRatio(50)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                resize(ratio + (e.key === "ArrowLeft" ? -3 : 3));
              }
            }}
          />
        )}
        {pane("canvas")}
      </div>
      {picker && <FilePicker type={other} select={select} close={() => setPicker(false)} />}
    </div>
  );
}
