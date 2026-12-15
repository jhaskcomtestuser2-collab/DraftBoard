import { useState } from "react";
import { FIcon, Action } from "./FormControls";
import { BrandMark } from "./Icons";
import { getFormBgStyle } from "../lib/formThemes";
import "./forms.css";

const answered = (v) => (Array.isArray(v) ? v.length > 0 : !!String(v ?? "").trim());

function Answer({ field, value, change }) {
  const common = {
    id: "answer-" + field.id,
    required: !!field.required,
    value: value ?? "",
    onChange: (e) => change(e.target.value),
    placeholder: field.placeholder || "",
    className: "fm-input",
  };
  if (field.type === "long_text") return <textarea {...common} rows={4} />;
  if (field.type === "select")
    return (
      <select {...common}>
        <option value="">Select an option</option>
        {field.options.map((opt, i) => (
          <option key={i} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  if (["radio", "checkbox"].includes(field.type)) {
    const multi = field.type === "checkbox";
    const chosen = Array.isArray(value) ? value : [];
    return (
      <div className="fv-choices">
        {field.options.map((opt, i) => (
          <label key={i}>
            <input
              type={field.type}
              name={field.id}
              checked={multi ? chosen.includes(opt) : value === opt}
              required={!multi && field.required}
              onChange={(e) =>
                change(multi ? (e.target.checked ? [...chosen, opt] : chosen.filter((v) => v !== opt)) : opt)
              }
            />
            {opt}
          </label>
        ))}
      </div>
    );
  }
  if (field.type === "rating")
    return (
      <div className="fv-stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            aria-label={n + " out of 5"}
            aria-pressed={value === String(n)}
            className={n <= Number(value) ? "filled" : ""}
            onClick={() => change(String(n))}
          >
            <FIcon name="rating" size={25} />
          </button>
        ))}
      </div>
    );
  return <input {...common} type={field.type === "short_text" ? "text" : field.type} />;
}

export default function FormView({ form, preview = false }) {
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const fields = form.fields || [];
  const count = fields.filter((f) => answered(answers[f.id])).length;
  async function submit(e) {
    e.preventDefault();
    const missing = fields.find((f) => f.required && !answered(answers[f.id]));
    if (missing) {
      setError("Please complete “" + missing.label + "”.");
      return;
    }
    if (preview) {
      setDone(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/f/" + form.slug, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send response.");
      setDone(true);
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className={"fm fv " + (preview ? "fv-preview" : "")}
      style={{ ...getFormBgStyle(form.bgTemplate), "--tone": form.themeColor }}
    >
      <div className="fv-inner">
        <div
          className="fm-row fv-logo"
          style={{ color: form.bgTemplate === "midnight" ? "white" : undefined }}
        >
          <BrandMark className="h-5 w-5" />
          {preview ? "Preview · Responses won’t be saved" : "Powered by Draftboard"}
        </div>
        {done ? (
          <div className="fm-empty">
            <span className="fm-symbol">
              <FIcon name="check" />
            </span>
            <h2>{preview ? "Preview complete" : "Response recorded"}</h2>
            <p>{form.thankYouMessage || "Thank you!"}</p>
            <Action
              label="Start again"
              onClick={() => {
                setAnswers({});
                setDone(false);
                setError("");
              }}
            >
              {preview ? "Preview again" : "Submit another response"}
            </Action>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h1>{form.title}</h1>
            {form.description && <p>{form.description}</p>}
            {fields.length > 0 && (
              <div className="fv-progress">
                <progress value={count} max={fields.length} />
                <small>
                  {count} of {fields.length}
                </small>
              </div>
            )}
            {fields.map((f) => (
              <fieldset key={f.id}>
                <legend>
                  {f.label}
                  {f.required && <span aria-label="required"> *</span>}
                </legend>
                {f.helpText && <p>{f.helpText}</p>}
                <Answer
                  field={f}
                  value={answers[f.id]}
                  change={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
                />
              </fieldset>
            ))}
            {error && <p role="alert">{error}</p>}
            <button type="submit" disabled={busy} className="fm-btn fm-primary">
              {busy ? "Sending…" : form.submitLabel || "Submit response"}
              <FIcon name="go" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
