"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconCheck, IconCopy, IconPlus, IconTrash } from "./Icons";

export default function FormsListClient() {
  const router = useRouter();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/forms")
      .then((r) => (r.ok ? r.json() : { forms: [] }))
      .then((d) => active && setForms(d.forms || []))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const createForm = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled Form" }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/forms/${data.form.id}`);
      }
    } finally {
      setCreating(false);
    }
  };

  const deleteForm = async (id) => {
    setForms((prev) => prev.filter((f) => f.id !== id));
    await fetch(`/api/forms/${id}`, { method: "DELETE" });
  };

  const copyLink = (form) => {
    const url = `${window.location.origin}/f/${form.slug}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(form.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Forms &amp; Surveys
          </h1>
          <p className="mt-1 text-sm text-muted">
            Build forms with drag-and-drop fields, share public links, and export responses to CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={createForm}
          disabled={creating}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-white hover:bg-foreground/90 disabled:opacity-60 sm:self-auto"
        >
          <IconPlus className="h-4 w-4" />
          {creating ? "Creating…" : "New form"}
        </button>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-surface" />
      ) : forms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <p className="text-base font-semibold text-foreground">No forms yet</p>
          <p className="mt-1 text-sm text-muted">
            Create your first survey or contact form to start collecting responses.
          </p>
          <button
            type="button"
            onClick={createForm}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-white hover:bg-foreground/90"
          >
            <IconPlus className="h-4 w-4" />
            Create form
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {forms.map((form) => (
            <div
              key={form.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 card-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/forms/${form.id}`}
                    className="text-base font-semibold text-foreground hover:text-accent"
                  >
                    {form.title}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      form.published
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {form.published ? "Live" : "Draft"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  {form.fieldCount} fields · {form.responseCount} responses
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs">
                <Link
                  href={`/forms/${form.id}`}
                  className="font-medium text-accent hover:underline"
                >
                  Open builder →
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => copyLink(form)}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] hover:bg-surface-muted"
                  >
                    {copiedId === form.id ? (
                      <>
                        <IconCheck className="h-3 w-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <IconCopy className="h-3 w-3" />
                        Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteForm(form.id)}
                    className="rounded-md p-1 text-muted hover:bg-rose-50 hover:text-rose-600"
                    title="Delete form"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
