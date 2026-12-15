"use client";

import { DECK_FORMAT } from "../lib/studioDeck";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { STUDIO_FORMATS } from "../lib/studioPresets";
import {
  getTemplatesForFormat,
  templateMatches,
  STUDIO_TEMPLATE_LAYOUTS,
} from "../lib/studioTemplateLibrary";
import { Preview, TemplatePreview } from "./StudioArtwork";
import { CustomSize, Glyph, Modal, Tool } from "./StudioControls";
import "./studio.css";

const formats = [4, 0, 1, 2, 5, 6, 7, 8, 3].map((i) => STUDIO_FORMATS[i]);
const formatIcons = [
  ["#7142ed", "M3 4h18v12H3zM12 16v5m-5 0h10M8 12V9m4 3V7m4 5v-2"],
  ["#d5307d", "M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 7h.2"],
  ["#a338cf", "M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M10 19h4M10 5h4"],
  ["#e04441", "M6 5h12q4 0 4 4v6q0 4-4 4H6q-4 0-4-4V9q0-4 4-4M10 9l5 3-5 3z"],
  ["#e0692e", "M5 3h14v18H5zM5 16l5-5 4 4 2-2 3 3M14 7h1"],
  ["#129e91", "M5 3h14v18H5zM8 7h8M8 11h8M8 15h4"],
  ["#335ad3", "M5 3h14v18H5zM8 16h8M8 12q3-3 6 0M12 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0"],
  ["#6955bc", "M2 5h20v14H2zM6 9h3v3H6zM13 10h5M13 14h3"],
  ["#147eb5", "M2 6h20v12H2zM6 10v4m4 0v-4m0 2q4-4 4 0v2"],
];
const templates = formats.flatMap((format) =>
  getTemplatesForFormat(format.id).map((t) => ({ ...t, format })),
);
const featured = [
  [0, 0],
  [1, 21],
  [4, 13],
  [2, 37],
  [7, 16],
  [8, 12],
  [5, 29],
  [6, 4],
  [3, 25],
  [0, 46],
  [1, 18],
  [4, 2],
].map(([i, n]) => ({ ...getTemplatesForFormat(formats[i].id)[n], format: formats[i] }));
const labels = [
  "Presentation",
  "Instagram Post",
  "Story",
  "YouTube",
  "Poster",
  "Flyer",
  "Resume",
  "Business Card",
  "LinkedIn",
];

export default function StudioListClient() {
  const router = useRouter();
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState("All");
  const [format, setFormat] = useState(null);
  const [limit, setLimit] = useState(12);
  const [dialog, setDialog] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/studio")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const data = await r.json();
        if (active) setDesigns(data.designs);
      })
      .catch(() => {
        if (active) setError("Unable to load your designs. Refresh to try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function create(f, tpl, blank = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    setDialog("");
    try {
      const res = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formatId: f.id,
          width: f.width,
          height: f.height,
          templateId: tpl?.id,
          blank,
          title: tpl?.title,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.design?.id) throw new Error();
      router.push("/studio/" + data.design.id);
    } catch {
      setError("Could not create this design. Please try again.");
      setBusy(false);
    }
  }

  async function remove() {
    const id = dialog.id;
    setDialog("");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/studio/" + id, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setDesigns((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setError("Could not delete the design. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function choose(f) {
    setFormat(f);
    setQuery("");
    setLayout("All");
    setLimit(12);
  }
  const results = useMemo(() => {
    const list =
      !format && !query.trim() && layout === "All"
        ? [...featured, ...templates.filter((t) => !featured.some((f) => f.id === t.id))]
        : templates;
    return list.filter(
      (t) =>
        (!format || format.id === t.formatId) &&
        (layout === "All" || layout === t.layout) &&
        templateMatches(t, query),
    );
  }, [format, layout, query]);
  const recent = designs.filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="ds ds-home">
      <section className="ds-hero">
        <div>
          <h1>Design Studio</h1>
          <p>Start with a blank canvas or customize a template.</p>
          <label className="ds-search">
            <Glyph name="search" size={20} />
            <input
              type="search"
              aria-label="Search designs and templates"
              placeholder="Search designs and templates"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setFormat(null);
                setLimit(12);
              }}
            />
          </label>
        </div>
        <div className="ds-posters" aria-hidden="true">
          {[featured[2], featured[1], featured[0]].map((t) => (
            <div key={t.id} style={{ aspectRatio: t.format.width + "/" + t.format.height }}>
              <TemplatePreview tpl={t} format={t.format} />
            </div>
          ))}
          <svg viewBox="0 0 64 64">
            <path
              d="M32 0Q34 30 64 32 34 34 32 64 30 34 0 32 30 30 32 0"
              fill="#fcf45d"
              stroke="#252336"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </section>
      <div className="ds-row ds-wrap">
        <h2>Create a design</h2>
        <Tool
          icon="resize"
          label="Custom size"
          className="ds-secondary ds-end"
          onClick={() => setDialog("custom")}
        >
          Custom size
        </Tool>
        <Tool icon="plus" label="New presentation" className="ds-primary" onClick={() => create(formats[0])}>
          New presentation · 8 slides
        </Tool>
      </div>
      <div className="ds-formats">
        {formats.map((f, i) => (
          <button
            key={f.id}
            title={f.label + " · " + f.width + " × " + f.height}
            aria-pressed={f.id === format?.id}
            onClick={() => choose(f === format ? null : f)}
          >
            <span style={{ background: formatIcons[i][0] + "13", color: formatIcons[i][0] }}>
              <svg
                viewBox="0 0 24 24"
                width="26"
                height="26"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.65}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={formatIcons[i][1]} />
              </svg>
            </span>
            {labels[i]}
            <small>
              {f.width} × {f.height}
            </small>
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {busy && (
        <div role="status" className="ds-busy">
          Working…
        </div>
      )}
      {!format && recent.length > 0 && (
        <>
          <div className="ds-row">
            <h2>Your designs</h2>
            <small>{recent.length} saved</small>
          </div>
          <div className="ds-recent">
            {recent.map((d) => (
              <article key={d.id}>
                <Link href={"/studio/" + d.id}>
                  <div className="ds-thumb">
                    {d.preview && <Preview page={d.preview} width={d.width} height={d.height} />}
                  </div>
                  <b>{d.title}</b>
                  <small>
                    {d.width} × {d.height} · {d.pageCount} {d.pageCount === 1 ? "page" : "pages"}
                  </small>
                </Link>
                <Tool label={"Delete " + d.title} icon="trash" onClick={() => setDialog(d)} />
              </article>
            ))}
          </div>
        </>
      )}
      {loading && <p>Loading designs…</p>}
      <div className="ds-row ds-wrap">
        <h2>{format ? format.label + " templates" : query ? "Search results" : "Explore templates"}</h2>
        <small>{results.length} templates</small>
        {format && (
          <>
            <Tool label="All formats" className="ds-end" icon="close" onClick={() => choose(null)}>
              All formats
            </Tool>
            <Tool
              className="ds-primary"
              label="Start blank"
              icon="plus"
              onClick={() => create(format, null, true)}
            >
              Start blank
            </Tool>
          </>
        )}
      </div>
      <div className="ds-chips">
        {STUDIO_TEMPLATE_LAYOUTS.map((l) => (
          <button
            aria-pressed={layout === l}
            key={l}
            onClick={() => {
              setLayout(l);
              setLimit(12);
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="ds-results">
        {results.slice(0, limit).map((t) => (
          <button key={t.id} disabled={busy} onClick={() => create(t.format, t)}>
            <div className="ds-thumb">
              <TemplatePreview tpl={t} format={t.format} />
            </div>
            <b>{t.theme}</b>
            <small>
              {t.formatId === DECK_FORMAT ? "8 slides" : t.format.label} · {t.layout}
            </small>
          </button>
        ))}
      </div>
      {results.length > limit && (
        <button className="ds-secondary ds-more" onClick={() => setLimit(limit + 24)}>
          Show more templates
        </button>
      )}
      {!results.length && (
        <p>
          No templates match these filters. <button onClick={() => choose(null)}>Clear filters</button>
        </p>
      )}
      {dialog === "custom" && (
        <Modal title="Custom size" onClose={() => setDialog("")}>
          <CustomSize action="Create design" onApply={create} />
        </Modal>
      )}
      {dialog?.id && (
        <Modal title="Delete design?" onClose={() => setDialog("")}>
          <p>“{dialog.title}” and all its pages will be permanently deleted.</p>
          <div className="ds-row">
            <button className="ds-secondary" onClick={() => setDialog("")}>
              Cancel
            </button>
            <button className="ds-primary ds-end" onClick={remove}>
              Delete design
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
