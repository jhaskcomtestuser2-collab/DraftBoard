import { useState } from "react";
import { FIcon, Action } from "./FormControls";
import { BrandMark } from "./Icons";
import { getFormBgStyle } from "../lib/formThemes";
import "./forms.css";

import { answered, evaluateForm, paise, ruleIssue } from "../lib/formRules";

async function checkout(options) {
  if (!window.Razorpay)
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => reject(Error("Could not load checkout."));
      document.head.appendChild(script);
    });
  return new Promise((resolve, reject) => {
    new window.Razorpay({
      ...options,
      config: {
        display: {
          blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } },
          sequence: ["block.upi"],
          preferences: { show_default_blocks: false },
        },
      },
      handler: resolve,
      modal: { ondismiss: () => reject(Error("Checkout closed.")) },
    }).open();
  });
}

async function submitForm(slug, body) {
  const res = await fetch("/api/f/" + slug, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Could not submit.");
  return result;
}

function Answer({ field, value, change }) {
  const common = {
    id: "answer-" + field.id,
    required: !!field.required,
    value: value ?? "",
    onChange: (e) => change(e.target.value),
    placeholder: field.placeholder || "",
    className: "fm-input",
  };
  if (field.type === "calculated")
    return <output className="fv-total">{value || "Waiting for numbers"}</output>;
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
                change(
                  multi ? (e.target.checked ? [...chosen, opt] : chosen.filter((v) => v !== opt)) : opt,
                )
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
  return (
    <input
      {...common}
      step={field.type === "number" ? "any" : undefined}
      type={field.type === "short_text" ? "text" : field.type}
    />
  );
}

export default function FormView({ form, preview = false }) {
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [proof, setProof] = useState(null);
  const d = form.design || {},
    w = form.workflow || {};
  const { visible: fields, answers: clean, errors } = evaluateForm(form.fields, answers);
  const one = d.conversational;
  const current = Math.min(step, Math.max(fields.length - 1, 0));
  const next = one && current < fields.length - 1;
  const shown = one ? fields.slice(current, current + 1) : fields;
  const count = fields.filter((f) => answered(clean[f.id])).length;
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const invalid = (next ? shown : fields).find((f) => errors[f.id]);
    if (invalid) {
      setError(errors[invalid.id]);
      setStep(fields.indexOf(invalid));
      return;
    }
    if (form.fields.some((f, i) => ruleIssue(f, form.fields.slice(0, i)))) {
      setError("Please finish configuring question rules in Builder.");
      return;
    }
    if (next) {
      setStep(current + 1);
      return;
    }
    if (preview) {
      setDone({});
      return;
    }
    setBusy(true);
    try {
      let result = await submitForm(form.slug, proof ? { proof } : { answers: clean });
      if (result.checkout) {
        const payment = await checkout(result.checkout);
        setProof(payment);
        result = await submitForm(form.slug, { proof: payment });
      }
      if (result.processing)
        throw Error("Payment received. Verify again in a moment to check your response.");
      setDone(result);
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
      data-shape={d.shape}
      data-banner={!!d.banner}
      style={{
        ...getFormBgStyle(form.bgTemplate),
        "--tone": form.themeColor,
        fontFamily: { serif: "Georgia, serif", mono: "monospace" }[d.font],
      }}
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
            {done.pdf && (
              <a
                className="fm-btn"
                download={done.pdfType + ".pdf"}
                href={"data:application/pdf;base64," + done.pdf}
              >
                Download {done.pdfType}
              </a>
            )}
            <Action
              label="Start again"
              onClick={() => {
                setStep(0);
                setProof(null);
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
            <header>
              {d.brand && <strong>{d.brand}</strong>}
              <h1>{form.title}</h1>
            </header>
            {form.description && <p>{form.description}</p>}
            {fields.length > 0 && (
              <div className="fv-progress">
                <progress value={one ? current + 1 : count} max={fields.length} />
                <small>
                  {one ? "Step " + (current + 1) : count} of {fields.length}
                </small>
              </div>
            )}
            {shown.map((f) => (
              <fieldset disabled={busy || !!proof} key={f.id}>
                <legend>
                  {f.label}
                  {f.required && <span aria-label="required"> *</span>}
                </legend>
                {f.helpText && <p>{f.helpText}</p>}
                <Answer
                  field={f}
                  value={f.type === "calculated" ? clean[f.id] : answers[f.id]}
                  change={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
                />
              </fieldset>
            ))}
            {one && current > 0 && !proof && (
              <button
                type="button"
                className="fm-btn"
                disabled={busy}
                onClick={() => {
                  setStep(current - 1);
                  setError("");
                }}
              >
                Back
              </button>
            )}
            {!next && w.payment && <p>UPI payment · INR {(paise(w.price) / 100).toFixed(2)}</p>}
            {proof && (
              <p>Payment reference {proof.razorpay_payment_id}. Retry verification without paying again.</p>
            )}
            {error && <p role="alert">{error}</p>}
            <button type="submit" disabled={busy} className="fm-btn fm-primary">
              {busy
                ? "Sending…"
                : next
                  ? "Continue"
                  : proof
                    ? "Verify payment"
                    : w.payment
                      ? preview
                        ? "Preview payment"
                        : "Pay with UPI"
                      : form.submitLabel || "Submit response"}
              <FIcon name="go" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
