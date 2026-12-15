"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FORM_PRESETS, BLANK_FORM, filterForms } from "../lib/formTemplates";
import { Action, Dialog, FIcon, FormArt, plural, SearchBox } from "./FormControls";
import "./forms.css";

const symbols = {
  contact: "email",
  feedback: "rating",
  rsvp: "date",
  application: "application",
  brief: "brief",
};
const date = (value) =>
  new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
async function request(url, options) {
  const r = await fetch(url, options);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Please try again.");
  return data;
}
export default function FormsListClient() {
  const router = useRouter();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState("grid");
  const [dialog, setDialog] = useState(null);
  const [copied, setCopied] = useState(null);
  useEffect(() => {
    let active = true;
    request("/api/forms")
      .then((data) => {
        if (active) setForms(data.forms);
      })
      .catch(() => {
        if (active) setError("Could not load your forms.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reload]);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(null), 1800);
    return () => clearTimeout(id);
  }, [copied]);
  function refresh() {
    setLoading(true);
    setError("");
    setReload((n) => n + 1);
  }
  const live = forms.filter((f) => f.published).length;
  const sum = (key) => forms.reduce((total, f) => total + (f[key] || 0), 0);
  const list = filterForms(forms, query, status, sort);
  const selected = dialog?.item;
  const mode = dialog?.mode;
  const open = (mode, item) => {
    setError("");
    setDialog({ mode, item });
  };
  const close = () => {
    if (!busy) {
      setDialog(null);
      setError("");
    }
  };
  async function copy(f) {
    try {
      await navigator.clipboard.writeText(window.location.origin + "/f/" + f.slug);
      setCopied(f.id);
    } catch {
      open("link", f);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const title = String(new FormData(e.currentTarget).get("title") || "").trim();
    if (["create", "duplicate", "rename"].includes(mode) && !title) {
      setError("Enter a form name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const send = (url, method, body) =>
        request(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (mode === "create" || mode === "duplicate") {
        const data = await send("/api/forms", "POST", {
          title,
          [mode === "duplicate" ? "duplicateId" : "templateId"]: selected.id,
        });
        router.push("/forms/" + data.form.id);
        return;
      }
      const url = "/api/forms/" + selected.id;
      if (mode === "delete") {
        await request(url, { method: "DELETE" });
        setForms((prev) => prev.filter((f) => f.id !== selected.id));
      } else {
        const patch = mode === "rename" ? { title } : { published: !selected.published };
        const { updatedAt } = await send(url, "PATCH", patch);
        setForms((prev) => prev.map((f) => (f.id === selected.id ? { ...f, ...patch, updatedAt } : f)));
      }
      setDialog(null);
    } catch (err) {
      setError(err.message || "The change could not be saved.");
    }
    setBusy(false);
  }
  const titles = {
    create: "Create form",
    rename: "Rename form",
    duplicate: "Duplicate form",
    delete: "Delete form",
    link: "Public link",
    publish: selected?.published ? "Unpublish form" : "Publish form",
    manage: "Manage form",
  };
  return (
    <div className="fm fm-home">
      <section className="fm-hero">
        <h1>Forms &amp; Surveys</h1>
        <p>Collect feedback, manage sign-ups and review responses.</p>
        <Action icon="plus" label="New form" onClick={() => open("create", BLANK_FORM)}>
          New form
        </Action>
        <FormArt />
      </section>
      <div className="fm-row">
        <h2>Start with a template</h2>
      </div>
      <div className="fm-presets">
        {FORM_PRESETS.map((t) => (
          <button key={t.id} onClick={() => open("create", t)} style={{ "--tone": t.themeColor }}>
            <span className="fm-symbol">
              <FIcon name={symbols[t.id]} size={21} />
            </span>
            <span>
              <b>{t.name}</b>
              <small>{plural(t.fields.length, "field")}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="fm-row fm-section">
        <h2>Your forms</h2>
        <Action icon="refresh" label="Refresh responses" onClick={refresh} disabled={busy || loading} />
        {forms.length > 0 && (
          <span className="fm-end fm-recent">
            <FIcon name="responses" />
            {plural(sum("weekCount"), "response")} in the last 7 days
          </span>
        )}
      </div>
      <div className="fm-toolbar">
        <div className="fm-status">
          {[
            ["all", "All", forms.length],
            ["live", "Live", live],
            ["draft", "Drafts", forms.length - live],
            ["responses", "Responses", sum("responseCount")],
          ].map(([id, name, count]) => (
            <button
              title={id === "responses" ? "Show forms with responses" : name}
              key={id}
              aria-pressed={status === id}
              onClick={() => setStatus(id)}
            >
              {name}
              <span>{count}</span>
            </button>
          ))}
        </div>
        <SearchBox placeholder="Search forms" value={query} onChange={setQuery} />
        <select
          className="fm-input"
          aria-label="Sort forms"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Last edited</option>
          <option value="activity">Last response</option>
          <option value="responses">Most responses</option>
          <option value="name">Name A–Z</option>
        </select>
        <div className="fm-switch">
          {["grid", "list"].map((v) => (
            <Action
              icon={v}
              key={v}
              label={v + " view"}
              aria-pressed={view === v}
              onClick={() => setView(v)}
            />
          ))}
        </div>
      </div>
      {error && !dialog && (
        <div role="alert">
          {error} <button onClick={refresh}>Retry</button>
        </div>
      )}
      {loading ? (
        <div className="fm-empty">Loading forms…</div>
      ) : list.length === 0 && !error ? (
        <div className="fm-empty">
          <FIcon name="brief" size={32} />
          <h3>{forms.length ? "No matching forms" : "Create your first form"}</h3>
          {forms.length ? (
            <Action
              label="Clear filters"
              onClick={() => {
                setStatus("all");
                setQuery("");
              }}
            >
              Clear filters
            </Action>
          ) : (
            <Action
              label="Create a blank form"
              className="fm-primary"
              onClick={() => open("create", BLANK_FORM)}
            >
              Create a blank form
            </Action>
          )}
        </div>
      ) : (
        <div className={"fm-collection fm-" + view}>
          {list.map((f) => {
            const href = "/forms/" + f.id;
            const preset = FORM_PRESETS.find((t) => t.title === f.title);
            return (
              <article key={f.id} className="fm-card" style={{ "--tone": f.themeColor || "#3458ed" }}>
                <div className="fm-row">
                  <span className="fm-symbol">
                    <FIcon name={symbols[preset?.id] || "brief"} size={21} />
                  </span>
                  <button
                    className={"fm-badge fm-end " + (f.published ? "is-live" : "")}
                    onClick={() => open("publish", f)}
                  >
                    {f.published ? "Live" : "Draft"}
                  </button>
                  <Action label={"Manage " + f.title} icon="more" onClick={() => open("manage", f)} />
                </div>
                <div className="fm-card-title">
                  <Link href={href}>
                    <h3>{f.title}</h3>
                  </Link>
                  <small>
                    {plural(f.fieldCount, "field")} · Edited {date(f.updatedAt)}
                  </small>
                </div>
                <Link href={href + "?tab=responses"} className="fm-count">
                  <FIcon name="responses" />
                  {plural(f.responseCount, "response")}
                  {f.weekCount > 0 && <span title="Last 7 days">+{f.weekCount} this week</span>}
                </Link>
                <div className="fm-row fm-actions">
                  <Link href={href} className="fm-btn fm-primary">
                    Open builder
                    <FIcon name="go" size={15} />
                  </Link>
                  <Link
                    className="fm-btn fm-end"
                    aria-label={"Preview " + f.title}
                    title="Preview"
                    href={href + "?tab=preview"}
                  >
                    <FIcon name="preview" />
                  </Link>
                  {f.published ? (
                    <Action
                      icon={copied === f.id ? "check" : "link"}
                      label={"Copy link for " + f.title}
                      onClick={() => copy(f)}
                    >
                      {copied === f.id ? "Copied" : "Link"}
                    </Action>
                  ) : (
                    <Action label={"Publish " + f.title} onClick={() => open("publish", f)}>
                      Publish
                    </Action>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {dialog && (
        <Dialog title={titles[mode]} close={close}>
          {mode === "manage" ? (
            <>
              <h3>{selected.title}</h3>
              {selected.lastResponseAt && <small>Last response {date(selected.lastResponseAt)}</small>}
              <div className="fm-management">
                <Action icon="short_text" label="Rename" onClick={() => open("rename", selected)}>
                  Rename
                </Action>
                <Action icon="copy" label="Duplicate" onClick={() => open("duplicate", selected)}>
                  Duplicate
                </Action>
                <Action icon="settings" label={titles.publish} onClick={() => open("publish", selected)}>
                  {titles.publish}
                </Action>
                {selected.published && (
                  <a href={"/f/" + selected.slug} className="fm-btn" target="_blank" rel="noreferrer">
                    <FIcon name="external" />
                    Open public form
                  </a>
                )}
                <a href={"/api/forms/" + selected.id + "/export-csv"} className="fm-btn" download>
                  <FIcon name="download" />
                  Export CSV
                </a>
                <Action
                  icon="trash"
                  label="Delete form"
                  className="fm-danger"
                  onClick={() => open("delete", selected)}
                >
                  Delete form
                </Action>
              </div>
            </>
          ) : mode === "link" ? (
            <input
              className="fm-input"
              readOnly
              value={window.location.origin + "/f/" + selected.slug}
              onFocus={(e) => e.target.select()}
            />
          ) : (
            <form onSubmit={submit}>
              {["create", "rename", "duplicate"].includes(mode) && (
                <label>
                  Form name
                  <input
                    className="fm-input"
                    name="title"
                    required
                    maxLength={160}
                    defaultValue={
                      mode === "duplicate" ? (selected.title + " copy").slice(0, 160) : selected.title
                    }
                    autoFocus
                    onFocus={(e) => e.target.select()}
                  />
                </label>
              )}
              {mode === "create" && (
                <>
                  {selected.description && <p>{selected.description}</p>}
                  {selected.fields.length > 0 && (
                    <ol>
                      {selected.fields.map((f) => (
                        <li key={f.label}>{f.label}</li>
                      ))}
                    </ol>
                  )}
                  <small>Starts as a private draft. Publish when you’re ready.</small>
                </>
              )}
              {mode === "duplicate" && (
                <p>
                  Copy the fields and settings into a private draft. Responses stay with the original form.
                </p>
              )}
              {mode === "delete" && (
                <p>
                  This permanently deletes “{selected.title}” and {plural(selected.responseCount, "response")}
                  .
                </p>
              )}
              {mode === "publish" && (
                <p>
                  {selected.published
                    ? "The public link will stop accepting responses. Existing responses will be kept."
                    : "Anyone with the link will be able to submit this form."}
                </p>
              )}
              {error && <p role="alert">{error}</p>}
              <div className="fm-row">
                <Action label="Cancel" disabled={busy} onClick={close}>
                  Cancel
                </Action>
                <button
                  type="submit"
                  disabled={busy}
                  className={"fm-btn fm-end " + (mode === "delete" ? "fm-red" : "fm-primary")}
                >
                  {busy ? "Saving…" : titles[mode]}
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </div>
  );
}
