import { useEffect, useRef, useState } from "react";
import { FIcon } from "./FormControls";
import { numeric, paise } from "../lib/formRules";
import { actionOrder, styles, quotation, sampleAnswers } from "../lib/workflowOptions";

const choices = (list) => list.map((x) => [x, x]);
const questions = (list, empty = "Select a question") => [["", empty], ...list.map((f) => [f.id, f.label])];
function Pick({ label, value, items, set }) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        className="fm-input"
        value={value ?? ""}
        onChange={(e) => set(e.target.value)}
      >
        {items.map(([id, title]) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
}
function Text({ label, value, set, hint = "", max, type = "text", ...props }) {
  return (
    <label>
      {label}
      <input
        className="fm-input"
        type={type}
        placeholder={hint}
        maxLength={type === "text" ? (max ?? 80) : undefined}
        max={type === "number" ? max : undefined}
        value={value ?? ""}
        onChange={(e) => set(e.target.value)}
        {...props}
      />
    </label>
  );
}
function Group({ title, note, children }) {
  return (
    <section className="wf-group">
      <h4>{title}</h4>
      {note && <p>{note}</p>}
      <div className="wf-grid">{children}</div>
    </section>
  );
}
function Rule({ form, step, set }) {
  const key = step + "Rule",
    rule = form.workflow?.[key] || {};
  const source = form.fields.find((f) => f.id === rule.field);
  const patch = (p) => set({ [key]: { ...rule, ...p } });
  return (
    <Group title="When to run" note="A skipped or unanswered question won’t trigger this action.">
      <Pick
        label="Run for"
        items={questions(form.fields, "Every response")}
        value={rule.field}
        set={(field) => set({ [key]: { field, op: "answered", value: "" } })}
      />
      {rule.field && (
        <>
          <Pick
            label="Condition"
            value={rule.op}
            set={(op) => patch({ op })}
            items={[
              ["answered", "Has an answer"],
              ["eq", "Is / includes"],
              ["ne", "Is not / excludes"],
              ...(source && numeric(source)
                ? [
                    ["gt", "Greater than"],
                    ["lt", "Less than"],
                  ]
                : []),
            ]}
          />
          {rule.op !== "answered" &&
            (source?.options?.length ? (
              <Pick
                label="Answer"
                value={rule.value}
                items={[["", "Choose"], ...choices(source.options)]}
                set={(value) => patch({ value })}
              />
            ) : (
              <Text
                type={["gt", "lt"].includes(rule.op) ? "number" : "text"}
                label="Match value"
                value={rule.value}
                set={(value) => patch({ value })}
              />
            ))}
        </>
      )}
    </Group>
  );
}
function TemplatePicker({ form, set }) {
  const w = form.workflow;
  const selected = styles.find((s) => s[0] === w.template) || styles[0];
  return (
    <Group title="Choose a design" note="All eight styles work with every document type.">
      <div className="wf-templates wf-full">
        {styles.map(([name, color, font]) => (
          <button
            key={name}
            aria-label={name}
            type="button"
            aria-pressed={name === selected[0]}
            onClick={() => set({ template: name, accent: "" })}
          >
            <span
              className={"wf-mini wf-" + name}
              style={{
                "--t": (name === selected[0] && w.accent) || color,
                fontFamily: font === "Times-Roman" ? "Georgia" : font === "Courier" ? "monospace" : "Arial",
              }}
            >
              <b>{w.pdf}</b>
              <i />
              <i />
            </span>
            {name}
          </button>
        ))}
      </div>
      <Text
        label="Issuer or business"
        value={w.issuer}
        set={(issuer) => set({ issuer })}
        hint={form.design?.brand || "Draftboard"}
      />
      <Text
        type="color"
        label="Accent color"
        value={w.accent || selected[1]}
        set={(accent) => set({ accent })}
      />
      <div className="wf-full">
        <Text
          label="Footer"
          value={w.footer}
          max={240}
          set={(footer) => set({ footer })}
          hint="Contact details or a closing line"
        />
      </div>
    </Group>
  );
}
function Certificate({ form, set, add }) {
  const w = form.workflow,
    c = w.certificate || {};
  const patch = (p) => set({ certificate: { ...c, ...p } });
  return (
    <>
      <Group
        title="Who receives the certificate?"
        note="Choose the answer that contains the recipient’s full name."
      >
        <Pick
          label="Recipient name"
          value={w.pdfField}
          items={questions(form.fields.filter((f) => ["short_text", "long_text"].includes(f.type)))}
          set={(pdfField) => set({ pdfField })}
        />
        <button
          className="fm-btn"
          onClick={() => add([{ label: "Full name", type: "short_text" }], ([pdfField]) => ({ pdfField }))}
        >
          + Add name question
        </button>
      </Group>
      <Group title="Certificate wording">
        <Text
          label="Certificate title"
          value={c.heading}
          max={65}
          hint="Certificate of Achievement"
          set={(heading) => patch({ heading })}
        />
        <Text label="Introduction" value={c.intro} hint="Presented to" set={(intro) => patch({ intro })} />
        <div className="wf-full">
          <Text
            label="Achievement or course"
            value={c.reason}
            hint={form.title}
            max={200}
            set={(reason) => patch({ reason })}
          />
        </div>
        <Text
          label="Signatory name"
          value={c.signer}
          max={60}
          hint="Issuer name"
          set={(signer) => patch({ signer })}
        />
        <Text
          label="Signatory role"
          value={c.role}
          max={60}
          hint="Program Director"
          set={(role) => patch({ role })}
        />
        <Pick
          label="Issue date"
          items={questions(
            form.fields.filter((f) => f.type === "date"),
            "Submission date",
          )}
          value={c.dateField}
          set={(dateField) => patch({ dateField })}
        />
        <Text
          label="Certificate ID prefix"
          disabled={!!c.hideId}
          value={c.prefix}
          max={12}
          hint="CERT"
          set={(prefix) => patch({ prefix })}
        />
        <label className="wf-full">
          <input
            type="checkbox"
            checked={!c.hideId}
            onChange={(e) => patch({ hideId: !e.target.checked })}
          />{" "}
          Include unique certificate ID
        </label>
      </Group>
    </>
  );
}
function Quote({ form, set, add }) {
  const w = form.workflow,
    q = w.quote || {},
    items = q.items || [];
  const patch = (p) => set({ quote: { ...q, ...p } });
  const numbers = form.fields.filter(numeric);
  const sample = quotation(w, sampleAnswers(form));
  const line = (i, p) => patch({ items: items.map((r, j) => (i === j ? { ...r, ...p } : r)) });
  return (
    <>
      <Group
        title="1. Ask your customer"
        note="Ask for a name, contact email and how many units they need. Add the questions below or map existing answers."
      >
        <Pick
          label="Customer or company"
          items={questions(form.fields, "Leave blank")}
          value={q.customer}
          set={(customer) => patch({ customer })}
        />
        <Pick
          label="Contact email"
          items={questions(
            form.fields.filter((f) => f.type === "email"),
            "Leave blank",
          )}
          value={q.email}
          set={(email) => patch({ email })}
        />
        <button
          className="fm-btn wf-full"
          onClick={() =>
            add(
              [
                { label: "Customer or company", type: "short_text" },
                { label: "Contact email", type: "email" },
                { label: "How many units do you need?", type: "number" },
              ],
              ([customer, email, quantity]) => ({
                quote: {
                  ...q,
                  customer,
                  email,
                  itemized: true,
                  items: [{ name: "", rate: "", ...items[0], quantity }, ...items.slice(1)],
                },
              }),
            )
          }
        >
          + Add and link 3 questions
        </button>
      </Group>
      <Group
        title="2. Set your prices"
        note="Enter your own rates for an itemized quote, or use an existing total as the subtotal."
      >
        <div className="wf-full">
          <Pick
            label="Pricing method"
            value={q.itemized ? "items" : "total"}
            set={(v) =>
              patch({ itemized: v === "items", items: items.length ? items : [{ name: "", rate: "" }] })
            }
            items={[
              ["items", "Unit price × quantity"],
              ["total", "Use a number or calculation"],
            ]}
          />
        </div>
        {q.itemized ? (
          <>
            {items.map((item, i) => (
              <div key={i} className="wf-full wf-item">
                <Text
                  label={"Item " + (i + 1)}
                  value={item.name}
                  max={60}
                  hint="Website design"
                  set={(name) => line(i, { name })}
                />
                <Text
                  label="Unit price (INR)"
                  value={item.rate}
                  type="number"
                  min="0"
                  step=".01"
                  hint="1500"
                  set={(rate) => line(i, { rate })}
                />
                <Pick
                  label="Quantity"
                  items={questions(numbers, "Fixed at 1")}
                  value={item.quantity}
                  set={(quantity) => line(i, { quantity })}
                />
                <button
                  className="fm-btn"
                  aria-label={"Remove item " + (i + 1)}
                  disabled={items.length === 1}
                  onClick={() => patch({ items: items.filter((_, j) => i !== j) })}
                >
                  <FIcon name="trash" />
                </button>
              </div>
            ))}
            <button
              className="fm-btn"
              disabled={items.length >= 8}
              onClick={() => patch({ items: [...items, { name: "", rate: "" }] })}
            >
              + Add item
            </button>
          </>
        ) : (
          <>
            <Pick
              label="Subtotal in INR"
              value={w.pdfField}
              items={questions(numbers)}
              set={(pdfField) => set({ pdfField })}
            />
            <Text
              label="Service"
              value={q.service}
              max={60}
              hint="Service"
              set={(service) => patch({ service })}
            />
          </>
        )}
      </Group>
      <Group
        title="3. Finalize the quote"
        note="Tax applies after the discount. This estimate does not change the fixed UPI payment."
      >
        <Text
          label="Discount (%)"
          value={q.discount}
          set={(discount) => patch({ discount })}
          type="number"
          min="0"
          max="100"
          hint="0"
        />
        <Text
          label="Tax (%)"
          value={q.tax}
          set={(tax) => patch({ tax })}
          type="number"
          min="0"
          max="100"
          hint="0"
        />
        <Text
          label="Valid for (days)"
          value={q.days}
          set={(days) =>
            patch({ days: days === "" ? null : Math.max(1, Math.min(365, Math.floor(Number(days)))) })
          }
          type="number"
          min="1"
          max="365"
          hint="14"
        />
        <Text
          label="Terms"
          value={q.terms}
          max={280}
          set={(terms) => patch({ terms })}
          hint="Delivery within 10 days"
        />
        {!sample.error && (
          <div className="wf-full wf-estimate">
            <strong>Sample total · INR {sample.total}</strong>
            <p>
              {q.itemized
                ? "Sample quantities use 2 units per linked question."
                : "Sample subtotal is INR 2500."}{" "}
              Subtotal {sample.subtotal} − discount {sample.discount} + tax {sample.tax}
            </p>
          </div>
        )}
      </Group>
    </>
  );
}

function PdfPanel({ form, set, add, flush, issue }) {
  const w = form.workflow;
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function sample() {
    setBusy(true);
    setError("");
    try {
      if (!(await flush())) throw Error();
      const response = await fetch("/api/forms/" + form.id + "/preview-pdf", { method: "POST" });
      if (!response.ok) throw Error();
      setPreview(URL.createObjectURL(await response.blob()));
    } catch {
      setError("Could not generate the sample. Check the settings and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Group title="Document settings">
        <Pick
          label="Document type"
          items={choices(["Application", "Quotation", "Certificate", ...(w.payment ? ["Receipt"] : [])])}
          value={w.pdf}
          set={(pdf) =>
            set({
              pdf,
              pdfField: "",
              ...(pdf === "Quotation" && !w.quote?.items?.length
                ? { quote: { ...w.quote, itemized: true, items: [{ name: "", rate: "" }] } }
                : {}),
            })
          }
        />
        <Pick
          label="Who can download?"
          items={[
            ["all", "Owner and respondent"],
            ["owner", "Owner only"],
          ]}
          value={w.ownerOnly ? "owner" : "all"}
          set={(v) => set({ ownerOnly: v === "owner" })}
        />
        <p className="wf-full">
          {w.pdf === "Receipt"
            ? "A receipt requires a verified UPI payment."
            : w.pdf === "Application"
              ? "Includes the submitted answers. Turn on UPI to also unlock receipts."
              : "Choose a template below, then preview a sample with fictional answers."}
        </p>
      </Group>
      {w.pdf === "Quotation" && <Quote form={form} set={set} add={add} />}
      {w.pdf === "Certificate" && <Certificate form={form} set={set} add={add} />}
      <TemplatePicker form={form} set={set} />
      <div className="wf-actions">
        <button className="fm-btn fm-primary" onClick={sample} disabled={busy || !!issue}>
          <FIcon name="preview" />
          {busy ? "Generating…" : "Preview PDF"}
        </button>
        <small>Uses sample data only</small>
      </div>
      {error && <p role="alert">{error}</p>}
      {preview && (
        <dialog
          className="wf-preview"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => setPreview("")}
        >
          <div className="wf-actions">
            <strong>Sample PDF</strong>
            <a className="fm-btn" href={preview} download="sample.pdf">
              Download
            </a>
            <button className="fm-btn" onClick={() => setPreview("")}>
              Close
            </button>
          </div>
          <iframe title="Sample PDF" src={preview} />
        </dialog>
      )}
    </>
  );
}

function issues(form) {
  const w = form.workflow || {},
    problems = {};
  if (w.payment && (!paise(w.price) || !form.integrations?.payment))
    problems.payment = "Enter a valid price and connect Razorpay to accept payments.";
  if (
    w.databaseId &&
    !form.databases?.some(
      (d) =>
        d.id === w.databaseId &&
        w.mapping?.some(
          (m) => d.columns.some((c) => c.id === m.column) && form.fields.some((f) => f.id === m.field),
        ),
    )
  )
    problems.database = "Choose a database and link at least one column.";
  if (
    w.pdf === "Certificate" &&
    !form.fields.some((f) => f.id === w.pdfField && ["short_text", "long_text"].includes(f.type))
  )
    problems.pdf = "Add or select a recipient name question.";
  if (w.pdf === "Quotation") {
    const q = w.quote || {};
    problems.pdf = quotation(w, sampleAnswers(form)).error;
    const ids = q.itemized ? q.items?.map((i) => i.quantity).filter(Boolean) : [w.pdfField];
    if (ids?.some((id) => !form.fields.some((f) => f.id === id && numeric(f))))
      problems.pdf = "Select an existing number or calculation for pricing.";
  }
  for (const key of actionOrder(w.order)) {
    const r = w[key + "Rule"];
    if (r?.field && (!form.fields.some((f) => f.id === r.field) || (r.op !== "answered" && !r.value)))
      problems[key] = "Complete the condition under When to run.";
  }
  return problems;
}
export default function Workflow({ form, update, flush }) {
  const w = form.workflow || {};
  const [selected, select] = useState("pdf");
  const panel = useRef(null);
  const set = (patch) => update({ workflow: { ...w, ...patch } });
  const order = actionOrder(w.order);
  const db = form.databases?.find((d) => d.id === w.databaseId);
  const steps = {
    start: ["go", "Customer submits form", "Only visible answers are included."],
    payment: [
      "application",
      "Collect UPI payment",
      w.payment && w.price ? "INR " + w.price + " per response" : "Verify payment before saving.",
    ],
    save: ["list", "Save response", "Stored in Responses."],
    database: ["grid", "Copy to database", db?.title || "Link a Draftboard table."],
    pdf: [
      "brief",
      "Generate PDF",
      w.pdf ? w.pdf + " · " + (w.template || "Ledger") : "Choose from eight designs.",
    ],
    task: ["checkbox", "Create sales task", w.taskTitle || "Assign a follow-up to yourself."],
    end: ["responses", "Update dashboard", "View results in Responses."],
  };
  const optional = { payment: !!w.payment, database: !!w.databaseId, pdf: !!w.pdf, task: !!w.task };
  const problems = issues(form);
  const index = order.indexOf(selected);
  function move(by) {
    const list = [...order];
    list.splice(index, 1);
    list.splice(index + by, 0, selected);
    set({ order: list });
  }
  function open(key) {
    select(key);
    if (window.innerWidth < 821)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" }));
    else if (panel.current) panel.current.scrollTop = 0;
  }
  function add(definitions, link) {
    const added = definitions.map((f) => ({
      ...f,
      options: [],
      required: true,
      id: "f-" + crypto.randomUUID(),
    }));
    update({ fields: [...form.fields, ...added], workflow: { ...w, ...link(added.map((f) => f.id)) } });
  }
  const active = optional[selected] ?? true;
  const issue = active ? problems[selected] : "";
  const [icon, title] = steps[selected];
  const toggle = (on) =>
    set(
      selected === "payment"
        ? { payment: on, ...(!on && w.pdf === "Receipt" ? { pdf: "Application" } : {}) }
        : selected === "pdf"
          ? { pdf: on ? "Application" : "" }
          : { task: on },
    );
  return (
    <main className="fw-scroll">
      <div className="fw-flow">
        <span className="fw-kicker">Submission workflow</span>
        <h2>What happens after submission?</h2>
        <p>Choose a step to customize it. Preview skips payments and actions.</p>
        <div className="wf-layout">
          <nav aria-label="Workflow steps" className="wf-steps">
            {["start", "payment", "save", ...order, "end"].map((key) => {
              const [symbol, name, note] = steps[key],
                on = optional[key] ?? true;
              const state = !(key in optional)
                ? "Automatic"
                : !on
                  ? "Off"
                  : problems[key]
                    ? "Setup"
                    : w[key + "Rule"]?.field
                      ? "Rule"
                      : "On";
              return (
                <button
                  key={key}
                  className={"wf-link " + (on ? "is-on" : "")}
                  aria-current={selected === key ? "step" : undefined}
                  onClick={() => open(key)}
                >
                  <span className="fw-node">
                    <FIcon name={symbol} size={19} />
                  </span>
                  <span>
                    <strong>{name}</strong>
                    <small>{note}</small>
                  </span>
                  <em data-state={state}>{state}</em>
                </button>
              );
            })}
          </nav>
          <article className="wf-panel" ref={panel}>
            <div className="wf-head">
              <FIcon name={icon} size={20} />
              <h3>{title}</h3>
              {index >= 0 && (
                <>
                  <button
                    className="fm-btn"
                    aria-label="Move step up"
                    title="Move step up"
                    disabled={index === 0}
                    onClick={() => move(-1)}
                  >
                    <FIcon name="up" />
                  </button>
                  <button
                    className="fm-btn"
                    aria-label="Move step down"
                    title="Move step down"
                    disabled={index === order.length - 1}
                    onClick={() => move(1)}
                  >
                    <FIcon name="down" />
                  </button>
                </>
              )}
              {selected in optional && selected !== "database" && (
                <input
                  role="switch"
                  type="checkbox"
                  aria-label={title}
                  checked={active}
                  onChange={(e) => toggle(e.target.checked)}
                />
              )}
            </div>
            {issue && (
              <p className="wf-warning" role="alert">
                {issue}
              </p>
            )}
            {!active && selected !== "database" && (
              <div className="wf-off">
                <h4>{selected === "pdf" ? "Create a document for each response" : steps[selected][1]}</h4>
                <p>
                  {selected === "pdf"
                    ? "Generate a certificate, quotation, application or paid receipt. Customize the design and choose who can download it."
                    : selected === "task"
                      ? "Choose a priority, due date and condition for new sales tasks."
                      : "Set a fixed INR price and require verified payment before saving."}
                </p>
                <button className="fm-btn fm-primary" onClick={() => toggle(true)}>
                  Enable {selected === "pdf" ? "PDF generation" : selected === "task" ? "tasks" : "UPI"}
                </button>
              </div>
            )}
            {selected === "start" && (
              <Group
                title="Submission"
                note="Build your questions in Builder. Required answers and calculations are checked before the workflow runs."
              >
                <Text
                  label="Submit button"
                  value={form.submitLabel}
                  max={60}
                  set={(submitLabel) => update({ submitLabel })}
                />
              </Group>
            )}
            {selected === "save" && (
              <Group
                title="Every response is saved"
                note="Draftboard stores visible answers and calculated totals before any optional actions. A failed action leaves the response available."
              >
                <button className="fm-btn" onClick={() => open("database")}>
                  Set up a database copy
                </button>
              </Group>
            )}
            {selected === "end" && (
              <Group
                title="After submission"
                note="Responses refreshes every 10 seconds while open. Check individual actions in the Workflow column."
              >
                <label className="wf-full">
                  Confirmation message
                  <textarea
                    className="fm-input"
                    rows={4}
                    maxLength={400}
                    value={form.thankYouMessage || ""}
                    onChange={(e) => update({ thankYouMessage: e.target.value })}
                  />
                </label>
              </Group>
            )}
            {selected === "payment" && active && (
              <Group
                title="Fixed payment"
                note={
                  form.integrations?.payment
                    ? "Razorpay connected. Disabling payment switches receipts to applications."
                    : "Razorpay is unavailable. Leave this off until the owner, keys and webhook are configured."
                }
              >
                <Text
                  label="Price in INR"
                  type="number"
                  min="1"
                  step="0.01"
                  value={w.price}
                  set={(price) => set({ price })}
                />
              </Group>
            )}
            {selected === "database" && (
              <Group
                title="Destination"
                note="Map answers to text, number and date columns. Choose Responses only to turn off copying."
              >
                <div className="wf-full">
                  <Pick
                    label="Also copy to"
                    value={w.databaseId}
                    items={[["", "Responses only"], ...(form.databases || []).map((d) => [d.id, d.title])]}
                    set={(databaseId) => set({ databaseId, mapping: [] })}
                  />
                </div>
                {db?.columns
                  .filter((c) => ["text", "number", "date"].includes(c.type))
                  .map((c) => (
                    <Pick
                      key={c.id}
                      label={c.name}
                      items={questions(
                        form.fields.filter(
                          (f) => c.type === "text" || (c.type === "date" ? f.type === "date" : numeric(f)),
                        ),
                        "Skip column",
                      )}
                      value={w.mapping?.find((m) => m.column === c.id)?.field}
                      set={(field) =>
                        set({
                          mapping: [
                            ...(w.mapping || []).filter((m) => m.column !== c.id),
                            ...(field ? [{ field, column: c.id }] : []),
                          ],
                        })
                      }
                    />
                  ))}
              </Group>
            )}
            {selected === "pdf" && active && (
              <PdfPanel form={form} set={set} add={add} flush={flush} issue={issue} />
            )}
            {selected === "task" && active && (
              <Group
                title="Follow-up details"
                note="New tasks appear in your Draftboard tasks. Deadlines use calendar days from submission."
              >
                <Text
                  label="Task title"
                  max={120}
                  hint="Follow up"
                  value={w.taskTitle}
                  set={(taskTitle) => set({ taskTitle })}
                />
                <Pick
                  label="Append to title"
                  items={questions(form.fields, "Form title")}
                  value={w.taskField}
                  set={(taskField) => set({ taskField })}
                />
                <Pick
                  label="Priority"
                  items={[
                    ["low", "Low"],
                    ["medium", "Medium"],
                    ["high", "High"],
                  ]}
                  value={w.priority || "medium"}
                  set={(priority) => set({ priority })}
                />
                <Pick
                  label="Initial status"
                  items={[
                    ["todo", "To do"],
                    ["in_progress", "In progress"],
                  ]}
                  value={w.taskStatus}
                  set={(taskStatus) => set({ taskStatus })}
                />
                <Text
                  label="Due in days"
                  type="number"
                  min="0"
                  max="365"
                  hint="No deadline"
                  value={w.dueDays}
                  set={(dueDays) =>
                    set({
                      dueDays:
                        dueDays === "" ? null : Math.max(0, Math.min(365, Math.floor(Number(dueDays)))),
                    })
                  }
                />
              </Group>
            )}
            {active && index >= 0 && <Rule step={selected} form={form} set={set} />}
          </article>
        </div>
      </div>
    </main>
  );
}
