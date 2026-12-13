"use client";

import { useEffect, useState } from "react";
import { getFormBgStyle } from "../lib/formThemes";
import { BrandMark, IconCheck } from "./Icons";

export default function PublicFormClient({ slug }) {
  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/f/${slug}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Form not available");
        return d;
      })
      .then((d) => active && setForm(d.form))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  const setAnswer = (fieldId, value) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
  };

  const toggleCheckbox = (fieldId, opt) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[fieldId]) ? prev[fieldId] : [];
      const next = current.includes(opt)
        ? current.filter((x) => x !== opt)
        : [...current, opt];
      return { ...prev, [fieldId]: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/f/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Loading form…
      </div>
    );
  }

  if (!form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-border bg-surface p-8">
          <p className="text-base font-semibold text-foreground">Form unavailable</p>
          <p className="mt-1 text-xs text-muted">{error || "This link may be closed."}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center canvas-shadow">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <IconCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-foreground">
            Response recorded
          </h1>
          <p className="mt-2 text-sm text-muted">
            {form.thankYouMessage || `Thank you for submitting "${form.title}".`}
          </p>
          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setSubmitted(false);
            }}
            className="mt-6 rounded-xl border border-border bg-background px-4 py-2 text-xs font-medium hover:bg-surface-muted"
          >
            Submit another response
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen px-4 py-12 transition-colors sm:px-6"
      style={getFormBgStyle(form.bgTemplate || "dots")}
    >
      <div className="mx-auto max-w-xl">
        <div
          className={`mb-6 flex items-center gap-2 text-xs ${
            form.bgTemplate === "midnight" ? "text-white/75" : "text-muted"
          }`}
        >
          <BrandMark className="h-5 w-5" />
          <span>Powered by Draftboard</span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-border bg-surface canvas-shadow"
        >
          <div className="h-2 w-full" style={{ backgroundColor: form.themeColor || "#2f55ff" }} />
          <div className="space-y-6 p-7 sm:p-9">
          <div className="border-b border-border pb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {form.title}
            </h1>
            {form.description && (
              <p className="mt-2 text-sm text-muted">{form.description}</p>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {(form.fields || []).map((field) => (
            <div key={field.id} className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">
                {field.label}
                {field.required && <span className="ml-1 text-rose-600">*</span>}
              </label>
              {field.helpText && (
                <p className="text-xs text-muted">{field.helpText}</p>
              )}

              {["short_text", "email", "number", "date"].includes(field.type) && (
                <input
                  type={
                    field.type === "short_text" ? "text" : field.type
                  }
                  required={Boolean(field.required)}
                  value={answers[field.id] || ""}
                  placeholder={field.placeholder || ""}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              )}

              {field.type === "long_text" && (
                <textarea
                  rows={4}
                  required={Boolean(field.required)}
                  value={answers[field.id] || ""}
                  placeholder={field.placeholder || ""}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
                />
              )}

              {field.type === "select" && (
                <select
                  required={Boolean(field.required)}
                  value={answers[field.id] || ""}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                >
                  <option value="">Select an option…</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {field.type === "radio" && (
                <div className="space-y-1.5 pt-1">
                  {(field.options || []).map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-foreground">
                      <input
                        type="radio"
                        name={field.id}
                        value={opt}
                        required={Boolean(field.required)}
                        checked={answers[field.id] === opt}
                        onChange={() => setAnswer(field.id, opt)}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              )}

              {field.type === "checkbox" && (
                <div className="space-y-1.5 pt-1">
                  {(field.options || []).map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-foreground">
                      <input
                        type="checkbox"
                        checked={Array.isArray(answers[field.id]) && answers[field.id].includes(opt)}
                        onChange={() => toggleCheckbox(field.id, opt)}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              )}

              {field.type === "rating" && (
                <div className="flex gap-2 pt-1">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setAnswer(field.id, String(num))}
                      className={`h-9 w-9 rounded-lg border text-sm font-semibold transition ${
                        answers[field.id] === String(num)
                          ? "border-accent bg-accent text-white"
                          : "border-border bg-background hover:bg-surface-muted"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: form.themeColor || "#2f55ff" }}
            className="w-full rounded-xl px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Submitting…" : form.submitLabel || "Submit response"}
          </button>
          </div>
        </form>
      </div>
    </div>
  );
}
