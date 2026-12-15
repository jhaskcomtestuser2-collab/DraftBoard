"use client";

import { useRef, useState } from "react";
import { deckThemes, slideCounts } from "../lib/presentationLayout";
import { IconClose, IconLayers } from "./Icons";
import "./documentSlides.css";

export default function DocumentSlides({ documentId, saveState, loading, wordCount }) {
  const modal = useRef(null);
  const [theme, setTheme] = useState(deckThemes[0].name);
  const [count, setCount] = useState(6);
  const [notes, setNotes] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [design, setDesign] = useState(null);
  const blocked = loading
    ? "Loading document…"
    : saveState === "saving"
      ? "Waiting for the latest edits to save…"
      : saveState !== "saved"
        ? "Save this document before generating slides."
        : !wordCount
          ? "Add some text to the document first."
          : "";

  async function submit(e) {
    e.preventDefault();
    if (busy || blocked) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/files/" + documentId + "/generate-presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme, count, notes }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.design?.id)
        throw new Error(result.error || "Could not create the presentation. Please try again.");
      setDesign(result.design);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="doc-slides-launch"
        aria-haspopup="dialog"
        title="Convert document to presentation"
        onClick={() => {
          setError("");
          setDesign(null);
          modal.current.showModal();
        }}
      >
        <IconLayers />
        Create slides
      </button>
      <dialog
        ref={modal}
        className="doc-slides"
        aria-labelledby="slides-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <header>
          <h2 id="slides-title">{design ? "Presentation ready" : "Create a presentation"}</h2>
          <button
            disabled={busy}
            aria-label="Close presentation dialog"
            type="button"
            onClick={() => modal.current.close()}
          >
            <IconClose />
          </button>
        </header>
        {design ? (
          <div role="status">
            <p>
              <strong>{design.title}</strong>
            </p>
            <p>{design.pageCount} editable slides saved in Studio. Your document is unchanged.</p>
            <a
              className="doc-slides-primary"
              href={"/studio/" + design.id}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Studio
            </a>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p>Turn {wordCount.toLocaleString("en-US")} words into an editable 16:9 deck.</p>
            <fieldset disabled={busy}>
              <legend>Slides including cover</legend>
              <div className="doc-slides-count">
                {slideCounts.map((n) => (
                  <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset disabled={busy}>
              <legend>Theme</legend>
              <div className="doc-slides-themes">
                {deckThemes.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    aria-pressed={theme === p.name}
                    onClick={() => setTheme(p.name)}
                  >
                    <span
                      style={{
                        background: p.bg,
                        color: p.text,
                        fontFamily: ["Editorial", "Forest", "Petal"].includes(p.name) ? "Georgia" : "Arial",
                      }}
                      aria-hidden="true"
                    >
                      Aa
                      <i style={{ background: p.accent }} />
                    </span>
                    {p.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              <input
                type="checkbox"
                checked={notes}
                disabled={busy}
                onChange={(e) => setNotes(e.target.checked)}
              />{" "}
              Include speaker notes
            </label>
            <p>
              Generating slides sends the saved title and text to OpenAI. Review the slides for accuracy
              before presenting.
            </p>
            {(blocked || error) && <p role="alert">{error || blocked}</p>}
            <button
              className="doc-slides-primary"
              type="submit"
              disabled={busy || !!blocked}
              aria-live="polite"
            >
              {busy ? "Creating slides…" : "Generate presentation"}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
