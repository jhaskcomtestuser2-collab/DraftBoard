"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { FORM_BG_TEMPLATES, getFormBgStyle } from "../lib/formThemes";
import { BrandMark, IconCheck, IconCopy, IconPlus, IconTrash } from "./Icons";

const FIELD_GROUPS = [
  {
    name: "Text",
    items: [
      { type: "short_text", label: "Short text", badge: "Aa" },
      { type: "long_text", label: "Long text", badge: "¶" },
      { type: "email", label: "Email", badge: "@" },
      { type: "number", label: "Number", badge: "#" },
    ],
  },
  {
    name: "Choice",
    items: [
      { type: "select", label: "Dropdown", badge: "▾" },
      { type: "radio", label: "Single choice", badge: "◉" },
      { type: "checkbox", label: "Checkboxes", badge: "☑" },
    ],
  },
  {
    name: "Special",
    items: [
      { type: "date", label: "Date", badge: "12" },
      { type: "rating", label: "Rating (1–5)", badge: "★" },
    ],
  },
];

const THEME_COLORS = [
  { name: "Cobalt", hex: "#2f55ff" },
  { name: "Ink", hex: "#141413" },
  { name: "Emerald", hex: "#059669" },
  { name: "Amber", hex: "#d97706" },
  { name: "Rose", hex: "#e11d48" },
];

const FORM_PRESETS = [
  {
    name: "Contact Form",
    title: "Contact Us",
    description: "Send us a message and we will respond within one business day.",
    fields: [
      { type: "short_text", label: "Full Name", placeholder: "Jane Doe", required: true },
      { type: "email", label: "Email Address", placeholder: "jane@company.com", required: true },
      { type: "long_text", label: "How can we help?", placeholder: "Tell us more…", required: true },
    ],
  },
  {
    name: "Feedback Survey",
    title: "Product Feedback",
    description: "Help us improve by sharing a quick rating and note.",
    fields: [
      { type: "rating", label: "How satisfied are you?", required: true },
      { type: "radio", label: "Would you recommend us?", options: ["Definitely", "Maybe", "Not yet"], required: true },
      { type: "long_text", label: "What should we improve next?", placeholder: "Share your thoughts…", required: false },
    ],
  },
  {
    name: "Event RSVP",
    title: "Event RSVP",
    description: "Confirm your attendance for our upcoming session.",
    fields: [
      { type: "short_text", label: "Your Name", required: true },
      { type: "email", label: "Email", required: true },
      { type: "select", label: "Session Preference", options: ["Morning", "Afternoon", "Recording only"], required: true },
      { type: "date", label: "Preferred Date", required: false },
    ],
  },
];

function makeFieldId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `f-${crypto.randomUUID().slice(0, 6)}`;
  }
  return `f-${Math.random().toString(36).slice(2, 8)}`;
}

export default function FormBuilderClient({ formId }) {
  const saveTimerRef = useRef(null);
  const [tab, setTab] = useState("builder"); // builder | preview | responses
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved");
  const [copied, setCopied] = useState(false);

  const [title, setTitle] = useState("Untitled Form");
  const [description, setDescription] = useState("");
  const [slug, setSlug] = useState("");
  const [publicUrl, setPublicUrl] = useState("");
  const [published, setPublished] = useState(true);
  const [themeColor, setThemeColor] = useState("#2f55ff");
  const [bgTemplate, setBgTemplate] = useState("dots");
  const [submitLabel, setSubmitLabel] = useState("Submit response");
  const [thankYouMessage, setThankYouMessage] = useState(
    "Thank you for submitting this form. Your response has been recorded."
  );
  const [fields, setFields] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [dragIndex, setDragIndex] = useState(null);
  const [responses, setResponses] = useState([]);

  const persist = useCallback(
    async (payload) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/forms/${formId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error();
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [formId]
  );

  const scheduleSave = useCallback(
    (overrides = {}) => {
      setSaveState("saving");
      const payload = {
        title,
        description,
        published,
        themeColor,
        bgTemplate,
        submitLabel,
        thankYouMessage,
        fields,
        ...overrides,
      };
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => persist(payload), 450);
    },
    [bgTemplate, description, fields, persist, published, submitLabel, thankYouMessage, themeColor, title]
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/forms/${formId}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Form not found");
        return d;
      })
      .then((data) => {
        if (!active) return;
        setTitle(data.form.title);
        setDescription(data.form.description || "");
        setSlug(data.form.slug);
        setPublicUrl(data.form.publicUrl);
        setPublished(Boolean(data.form.published));
        setThemeColor(data.form.themeColor || "#2f55ff");
        setBgTemplate(data.form.bgTemplate || "dots");
        setSubmitLabel(data.form.submitLabel || "Submit response");
        setThankYouMessage(
          data.form.thankYouMessage ||
            "Thank you for submitting this form. Your response has been recorded."
        );
        setFields(data.form.fields || []);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [formId]);

  useEffect(() => {
    if (tab !== "responses") return;
    let active = true;
    fetch(`/api/forms/${formId}/responses`)
      .then((r) => (r.ok ? r.json() : { responses: [] }))
      .then((d) => active && setResponses(d.responses || []));
    return () => {
      active = false;
    };
  }, [formId, tab]);

  const addField = (type) => {
    const labelMap = {
      short_text: "Short text question",
      long_text: "Detailed response",
      email: "Email address",
      number: "Number",
      select: "Choose an option",
      radio: "Select one",
      checkbox: "Select all that apply",
      date: "Select a date",
      rating: "Rate your experience",
    };
    const needsOptions = ["select", "radio", "checkbox"].includes(type);
    const next = [
      ...fields,
      {
        id: makeFieldId(),
        type,
        label: labelMap[type] || "Question",
        placeholder: "",
        helpText: "",
        required: false,
        options: needsOptions ? ["Option 1", "Option 2"] : [],
      },
    ];
    setFields(next);
    setSelectedIdx(next.length - 1);
    scheduleSave({ fields: next });
  };

  const applyPreset = (preset) => {
    const nextFields = preset.fields.map((f) => ({
      id: makeFieldId(),
      placeholder: "",
      helpText: "",
      options: [],
      ...f,
    }));
    setTitle(preset.title);
    setDescription(preset.description);
    setFields(nextFields);
    setSelectedIdx(0);
    scheduleSave({
      title: preset.title,
      description: preset.description,
      fields: nextFields,
    });
  };

  const updateField = (idx, patch) => {
    const next = fields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    setFields(next);
    scheduleSave({ fields: next });
  };

  const duplicateField = (idx) => {
    const target = fields[idx];
    if (!target) return;
    const copy = { ...target, id: makeFieldId(), label: `${target.label} (Copy)` };
    const next = [...fields.slice(0, idx + 1), copy, ...fields.slice(idx + 1)];
    setFields(next);
    setSelectedIdx(idx + 1);
    scheduleSave({ fields: next });
  };

  const moveField = (idx, delta) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= fields.length) return;
    const next = [...fields];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setFields(next);
    setSelectedIdx(targetIdx);
    scheduleSave({ fields: next });
  };

  const removeField = (idx) => {
    const next = fields.filter((_, i) => i !== idx);
    setFields(next);
    setSelectedIdx(Math.max(0, idx - 1));
    scheduleSave({ fields: next });
  };

  const handleDrop = (targetIdx) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    const next = [...fields];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIdx, 0, moved);
    setDragIndex(null);
    setFields(next);
    setSelectedIdx(targetIdx);
    scheduleSave({ fields: next });
  };

  const copyUrl = () => {
    if (!publicUrl) return;
    navigator.clipboard?.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const downloadCsv = () => {
    const a = document.createElement("a");
    a.href = `/api/forms/${formId}/export-csv`;
    a.download = `${slug || "form"}-responses.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (error && !loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <p className="text-lg font-semibold text-foreground">{error}</p>
        <Link href="/dashboard/forms" className="mt-4 text-sm text-accent hover:underline">
          ← Back to Forms
        </Link>
      </div>
    );
  }

  const pickRandomTheme = () => {
    const candidates = FORM_BG_TEMPLATES.filter((t) => t.id !== bgTemplate);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || FORM_BG_TEMPLATES[0];
    setBgTemplate(pick.id);
    setThemeColor(pick.accent);
    scheduleSave({ bgTemplate: pick.id, themeColor: pick.accent });
  };

  return (
    <div className="flex min-h-screen flex-col transition-all duration-300" style={getFormBgStyle(bgTemplate)}>
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Link href="/dashboard/forms" className="shrink-0 rounded-lg p-1 hover:bg-surface-muted" title="Back to Forms">
              <BrandMark className="h-6 w-6" />
            </Link>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                scheduleSave({ title: e.target.value });
              }}
              className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm font-semibold outline-none hover:bg-surface-muted/60 focus:bg-background"
            />
          </div>

          {/* Center Tabs */}
          <div className="hidden items-center gap-1 rounded-lg border border-border bg-background p-0.5 text-xs md:flex">
            {[
              { id: "builder", label: "Builder" },
              { id: "preview", label: "Preview" },
              { id: "responses", label: "Responses" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  tab === t.id ? "bg-foreground text-white" : "text-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1 text-[11px] text-muted sm:inline-flex">
              <span className={`h-1.5 w-1.5 rounded-full ${saveState === "saving" ? "bg-amber-500" : saveState === "error" ? "bg-rose-500" : "bg-emerald-500"}`} />
              {saveState === "saving" ? "Saving" : saveState === "error" ? "Error" : "Saved"}
            </span>

            <button
              type="button"
              onClick={() => {
                const next = !published;
                setPublished(next);
                scheduleSave({ published: next });
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                published ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {published ? "Live" : "Draft"}
            </button>

            <button
              type="button"
              onClick={copyUrl}
              className="inline-flex items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
            >
              {copied ? <IconCheck className="h-3.5 w-3.5" /> : <IconCopy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Share"}
            </button>

            <Suspense fallback={<div className="h-7 w-7 rounded-full bg-surface-muted" />}>
              <UserButton />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {loading ? (
          <div className="h-52 animate-pulse rounded-2xl border border-border bg-surface" />
        ) : tab === "builder" ? (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
            {/* Left Palette */}
            <aside className="w-full shrink-0 space-y-4 lg:sticky lg:top-20 lg:w-56">
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Fields
                </p>
                <div className="space-y-4">
                  {FIELD_GROUPS.map((group) => (
                    <div key={group.name}>
                      <p className="mb-1.5 text-[10px] font-medium text-muted">{group.name}</p>
                      <div className="space-y-1">
                        {group.items.map((ft) => (
                          <button
                            key={ft.type}
                            type="button"
                            onClick={() => addField(ft.type)}
                            className="flex w-full items-center gap-2.5 rounded-lg border border-transparent px-2.5 py-1.5 text-left text-xs font-medium text-foreground transition hover:border-border hover:bg-background"
                          >
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-muted font-mono text-[10px] text-foreground">
                              {ft.badge}
                            </span>
                            {ft.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Starter presets
                </p>
                <div className="space-y-1">
                  {FORM_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-left text-xs font-medium text-foreground transition hover:border-accent hover:bg-accent-soft/40"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Center Form Canvas */}
            <section className="min-w-0 flex-1 space-y-3.5">
              {/* Header Card with Theme Top Accent */}
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="h-2 w-full" style={{ backgroundColor: themeColor }} />
                <div className="p-6">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      scheduleSave({ title: e.target.value });
                    }}
                    className="w-full bg-transparent text-2xl font-semibold tracking-[-0.02em] outline-none"
                  />
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      scheduleSave({ description: e.target.value });
                    }}
                    placeholder="Add a short description for respondents…"
                    className="mt-2 w-full bg-transparent text-sm text-muted outline-none"
                  />
                </div>
              </div>

              {/* Fields */}
              {fields.map((field, idx) => {
                const isSelected = selectedIdx === idx;
                return (
                  <div
                    key={field.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(idx)}
                    onClick={() => setSelectedIdx(idx)}
                    className={`rounded-2xl border bg-surface p-5 transition ${
                      isSelected
                        ? "border-accent ring-2 ring-accent/15 shadow-sm"
                        : "border-border hover:border-foreground/20"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="cursor-grab font-mono text-[10px] uppercase tracking-wider text-muted active:cursor-grabbing">
                        ⋮⋮ {idx + 1}. {field.type.replace("_", " ")}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, -1);
                          }}
                          disabled={idx === 0}
                          className="rounded px-1.5 py-0.5 text-muted hover:bg-surface-muted disabled:opacity-30"
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(idx, 1);
                          }}
                          disabled={idx === fields.length - 1}
                          className="rounded px-1.5 py-0.5 text-muted hover:bg-surface-muted disabled:opacity-30"
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateField(idx);
                          }}
                          className="rounded px-1.5 py-0.5 text-muted hover:bg-surface-muted"
                          title="Duplicate field"
                        >
                          <IconCopy className="h-3.5 w-3.5" />
                        </button>
                        <label className="ml-1 flex items-center gap-1 text-[11px] text-muted">
                          <input
                            type="checkbox"
                            checked={Boolean(field.required)}
                            onChange={(e) => updateField(idx, { required: e.target.checked })}
                          />
                          Req
                        </label>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeField(idx);
                          }}
                          className="rounded p-1 text-muted hover:bg-rose-50 hover:text-rose-600"
                          title="Delete field"
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(idx, { label: e.target.value })}
                      className="mt-2.5 w-full bg-transparent text-[15px] font-semibold text-foreground outline-none focus:rounded focus:bg-background focus:px-2"
                    />
                    <input
                      type="text"
                      value={field.helpText || ""}
                      onChange={(e) => updateField(idx, { helpText: e.target.value })}
                      placeholder="Optional helper text…"
                      className="mt-1 w-full bg-transparent text-xs text-muted outline-none"
                    />

                    {/* Visual Field Preview */}
                    <div className="mt-3">
                      {["short_text", "email", "number", "date"].includes(field.type) && (
                        <input
                          type="text"
                          value={field.placeholder || ""}
                          onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                          placeholder="Placeholder text…"
                          className="w-full rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs text-muted outline-none focus:border-accent"
                        />
                      )}
                      {field.type === "long_text" && (
                        <div className="h-16 rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs text-muted">
                          Long answer area…
                        </div>
                      )}
                      {field.type === "rating" && (
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span
                              key={n}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-xs font-semibold text-muted"
                            >
                              {n}
                            </span>
                          ))}
                        </div>
                      )}
                      {["select", "radio", "checkbox"].includes(field.type) && (
                        <div className="space-y-2">
                          {(field.options || []).map((opt, optIdx) => (
                            <div key={`${field.id}-opt-${optIdx}`} className="flex items-center gap-2.5">
                              {field.type === "radio" ? (
                                <span className="h-4 w-4 shrink-0 rounded-full border-2 border-border bg-surface" />
                              ) : field.type === "checkbox" ? (
                                <span className="h-4 w-4 shrink-0 rounded-[4px] border-2 border-border bg-surface" />
                              ) : (
                                <span className="w-4 shrink-0 text-center font-mono text-[10px] text-muted">
                                  {optIdx + 1}.
                                </span>
                              )}
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const nextOpts = [...(field.options || [])];
                                  nextOpts[optIdx] = e.target.value;
                                  updateField(idx, { options: nextOpts });
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="flex-1 rounded-lg border border-transparent bg-background px-2.5 py-1.5 text-xs text-foreground outline-none hover:border-border focus:border-accent focus:bg-surface"
                              />
                              {(field.options || []).length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const nextOpts = (field.options || []).filter((_, i) => i !== optIdx);
                                    updateField(idx, { options: nextOpts });
                                  }}
                                  className="rounded p-1 text-muted hover:bg-rose-50 hover:text-rose-600"
                                  title="Remove option"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextOpts = [
                                ...(field.options || []),
                                `Option ${(field.options || []).length + 1}`,
                              ];
                              updateField(idx, { options: nextOpts });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent-soft"
                          >
                            + Add option
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => addField("short_text")}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border bg-surface/60 py-3.5 text-xs font-medium text-muted transition hover:border-accent hover:text-accent"
              >
                <IconPlus className="h-3.5 w-3.5" />
                Add question
              </button>
            </section>

            {/* Right Theme & Settings Inspector */}
            <aside className="w-full shrink-0 space-y-4 lg:sticky lg:top-20 lg:w-64">
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-4 text-xs">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Form settings
                </p>

                <div>
                  <p className="mb-1.5 font-medium text-foreground">Theme accent</p>
                  <div className="flex gap-2">
                    {THEME_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => {
                          setThemeColor(c.hex);
                          scheduleSave({ themeColor: c.hex });
                        }}
                        style={{ backgroundColor: c.hex }}
                        className={`h-6 w-6 rounded-full border transition ${
                          themeColor === c.hex ? "scale-110 ring-2 ring-foreground/40 border-white" : "border-transparent"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="font-medium text-foreground">Background</p>
                    <button
                      type="button"
                      onClick={pickRandomTheme}
                      className="rounded-md bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent transition hover:opacity-85"
                    >
                      Random
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {FORM_BG_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        title={tpl.name}
                        onClick={() => {
                          setBgTemplate(tpl.id);
                          scheduleSave({ bgTemplate: tpl.id });
                        }}
                        style={tpl.style}
                        className={`h-7 rounded-lg border transition ${
                          bgTemplate === tpl.id
                            ? "scale-105 border-accent ring-2 ring-accent/40"
                            : "border-border hover:scale-105"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-foreground">
                    Submit button text
                  </label>
                  <input
                    type="text"
                    value={submitLabel}
                    onChange={(e) => {
                      setSubmitLabel(e.target.value);
                      scheduleSave({ submitLabel: e.target.value });
                    }}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-foreground">
                    Thank-you message
                  </label>
                  <textarea
                    rows={3}
                    value={thankYouMessage}
                    onChange={(e) => {
                      setThankYouMessage(e.target.value);
                      scheduleSave({ thankYouMessage: e.target.value });
                    }}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none focus:border-accent"
                  />
                </div>

                {slug && (
                  <div className="border-t border-border pt-3">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Public link
                    </p>
                    <Link
                      href={`/f/${slug}`}
                      target="_blank"
                      className="block truncate font-mono text-[11px] text-accent hover:underline"
                    >
                      /f/{slug} ↗
                    </Link>
                  </div>
                )}
              </div>
            </aside>
          </div>
        ) : tab === "preview" ? (
          <div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="h-2 w-full" style={{ backgroundColor: themeColor }} />
            <div className="space-y-5 p-8">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h2>
                {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
              </div>
              {fields.map((f) => (
                <div key={f.id} className="space-y-1">
                  <label className="block text-sm font-medium text-foreground">
                    {f.label}
                    {f.required && <span className="ml-1 text-rose-600">*</span>}
                  </label>
                  {f.helpText && <p className="text-xs text-muted">{f.helpText}</p>}
                  <div className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-muted">
                    {f.placeholder || `${f.type.replace("_", " ")} input preview`}
                  </div>
                </div>
              ))}
              <button
                type="button"
                style={{ backgroundColor: themeColor }}
                className="w-full rounded-xl py-2.5 text-sm font-medium text-white"
              >
                {submitLabel || "Submit response"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">
                {responses.length} total {responses.length === 1 ? "response" : "responses"}
              </p>
              <button
                type="button"
                onClick={downloadCsv}
                className="rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-white hover:bg-foreground/90"
              >
                Export CSV
              </button>
            </div>

            {responses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center text-sm text-muted">
                No responses yet. Share <span className="font-mono text-foreground">/f/{slug}</span> to collect submissions.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-[#f8f7f4] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-4 py-3">Submitted</th>
                      {fields.map((f) => (
                        <th key={f.id} className="px-4 py-3">{f.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {responses.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-mono text-muted">
                          {new Date(r.createdAt).toLocaleString()}
                        </td>
                        {fields.map((f) => {
                          const v = r.answers?.[f.id];
                          return (
                            <td key={f.id} className="px-4 py-3 text-foreground">
                              {Array.isArray(v) ? v.join(", ") : String(v ?? "—")}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
