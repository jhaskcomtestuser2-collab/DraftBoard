"use client";

import { useEffect, useState } from "react";
import FormView from "./FormView";

export default function PublicFormClient({ slug }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/f/" + slug)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "This form is unavailable.");
        if (active) setForm(data.form);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  if (!form)
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        {error || "Loading form…"}
      </div>
    );
  return <FormView form={form} />;
}
