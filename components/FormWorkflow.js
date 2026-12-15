import { FIcon } from "./FormControls";
import { numeric, ruleIssue, paise } from "../lib/formRules";
import "./formWorkflow.css";

function Pick({ label, value, items, set }) {
  return (
    <label>
      {label}
      <select className="fm-input" value={value ?? ""} onChange={(e) => set(e.target.value)}>
        {items.map(([id, title]) => (
          <option value={id} key={id}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
}
const fields = (list, empty = "Select question") => [["", empty], ...list.map((f) => [f.id, f.label])];
export function DesignOptions({ form, update }) {
  const d = form.design || {};
  const set = (patch) => update({ design: { ...d, ...patch } });
  return (
    <div className="fw-options">
      <h4>Form experience</h4>
      <Pick
        label="Layout"
        value={d.conversational ? "one" : "all"}
        set={(v) => set({ conversational: v === "one" })}
        items={[
          ["all", "All questions"],
          ["one", "One question at a time"],
        ]}
      />
      <label>
        Brand name
        <input
          className="fm-input"
          value={d.brand || ""}
          maxLength={80}
          placeholder="Your business"
          onChange={(e) => set({ brand: e.target.value })}
        />
      </label>
      <Pick
        label="Typography"
        value={d.font || "sans"}
        set={(font) => set({ font })}
        items={[
          ["sans", "Modern sans"],
          ["serif", "Editorial serif"],
          ["mono", "Monospace"],
        ]}
      />
      <Pick
        label="Corners"
        value={d.shape || "round"}
        set={(shape) => set({ shape })}
        items={[
          ["round", "Round"],
          ["soft", "Soft"],
          ["square", "Square"],
        ]}
      />
      <label>
        <input type="checkbox" checked={!!d.banner} onChange={(e) => set({ banner: e.target.checked })} />{" "}
        Gradient header
      </label>
    </div>
  );
}

export function FieldRules({ field: f, previous, change }) {
  const c = f.condition || {},
    r = f.formula || {};
  const source = previous.find((q) => q.id === c.field);
  const nums = previous.filter(numeric);
  const formula = (patch) => change({ formula: { op: "*", ...r, ...patch } });
  const condition = (patch) => change({ condition: { op: "eq", ...c, ...patch } });
  const issue = ruleIssue(f, previous);
  return (
    <>
      {f.type === "calculated" && (
        <div className="fw-controls">
          <Pick
            label="Calculate"
            items={fields(nums, "Earlier number")}
            value={r.left}
            set={(left) => formula({ left })}
          />
          <Pick
            label="Operation"
            value={r.op || "*"}
            set={(op) => formula({ op })}
            items={[
              ["*", "Multiply"],
              ["+", "Add"],
              ["-", "Subtract"],
              ["/", "Divide"],
            ]}
          />
          <Pick
            label="Use"
            items={fields(nums, "Fixed value")}
            value={r.right}
            set={(right) => formula({ right })}
          />
          {!r.right && (
            <label>
              Value
              <input
                className="fm-input"
                type="number"
                value={r.constant ?? ""}
                onChange={(e) => formula({ constant: e.target.value })}
              />
            </label>
          )}
        </div>
      )}
      {(previous.length > 0 || c.field) && (
        <details className="fw-rule" open={c.field ? true : undefined}>
          <summary>{c.field ? "Conditional question" : "Add display rule"}</summary>
          <div className="fw-controls">
            <Pick
              label="Show when"
              value={c.field}
              items={fields(previous, "Always visible")}
              set={(field) => change({ condition: { field, op: "eq", value: "" } })}
            />
            {c.field && (
              <>
                <Pick
                  label="Comparison"
                  value={c.op}
                  items={[
                    ["eq", "Is / includes"],
                    ["ne", "Is not / excludes"],
                    ["answered", "Is answered"],
                    ...(source && numeric(source)
                      ? [
                          ["gt", "Greater than"],
                          ["lt", "Less than"],
                        ]
                      : []),
                  ]}
                  set={(op) => condition({ op })}
                />
                {c.op !== "answered" &&
                  (source?.options?.length ? (
                    <Pick
                      label="Answer"
                      items={[["", "Select answer"], ...source.options.map((v) => [v, v])]}
                      value={c.value}
                      set={(value) => condition({ value })}
                    />
                  ) : (
                    <label>
                      Answer
                      <input
                        className="fm-input"
                        value={c.value || ""}
                        onChange={(e) => condition({ value: e.target.value })}
                      />
                    </label>
                  ))}
              </>
            )}
          </div>
        </details>
      )}
      {issue && <small role="alert">{issue}</small>}
    </>
  );
}

function Step({ icon, title, note, enabled, toggle, children }) {
  return (
    <section className={"fw-step " + (enabled ? "is-on" : "")}>
      <span className="fw-node">
        <FIcon name={icon} size={20} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{note}</p>
      </div>
      {toggle ? (
        <input
          type="checkbox"
          role="switch"
          aria-label={title}
          checked={!!enabled}
          onChange={(e) => toggle(e.target.checked)}
        />
      ) : (
        <small>Automatic</small>
      )}
      {enabled && children && <div className="fw-controls">{children}</div>}
    </section>
  );
}
export function Workflow({ form, update }) {
  const w = form.workflow || {},
    status = form.integrations || {};
  const set = (patch) => update({ workflow: { ...w, ...patch } });
  const database = form.databases?.find((db) => db.id === w.databaseId);
  const options = w.pdf === "Quotation" ? form.fields.filter(numeric) : form.fields;
  return (
    <main className="fw-scroll">
      <div className="fw-flow">
        <span className="fw-kicker">Submission workflow</span>
        <h2>What happens after submission?</h2>
        <p>Choose the steps for each new response. Preview runs without payments or actions.</p>
        <Step
          icon="go"
          enabled
          title="Customer submits form"
          note="Only answers on the customer’s path are included."
        />
        <Step
          icon="application"
          enabled={w.payment}
          toggle={(payment) => set({ payment, ...(!payment && w.pdf === "Receipt" ? { pdf: "" } : {}) })}
          title="Collect UPI payment"
          note="Require a verified payment before recording the response."
        >
          <label>
            Price in INR
            <input
              className="fm-input"
              type="number"
              min="1"
              step="0.01"
              value={w.price ?? ""}
              placeholder="500.00"
              onChange={(e) => set({ price: e.target.value })}
            />
          </label>
          {!paise(w.price) && <small role="alert">Enter at least INR 1 with up to two decimals.</small>}
          {!status.payment && (
            <small role="alert">
              Checkout unavailable. Configure the owner, Razorpay keys and webhook before accepting
              payments.
            </small>
          )}
        </Step>
        <Step
          icon="list"
          enabled
          title="Save to database"
          note="Store answers in this form’s Responses table."
        >
          <Pick
            label="Also copy to"
            items={[["", "Responses only"], ...(form.databases || []).map((db) => [db.id, db.title])]}
            value={w.databaseId}
            set={(databaseId) => set({ databaseId, mapping: [] })}
          />
          {database?.columns
            .filter((c) => ["text", "number", "date"].includes(c.type))
            .map((c) => (
              <Pick
                key={c.id}
                label={c.name}
                items={fields(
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
          {w.databaseId && (!database || !w.mapping?.length) && (
            <small role="alert">Select a database and map at least one text, number or date column.</small>
          )}
        </Step>
        <Step
          icon="brief"
          title="Generate PDF"
          note="Save a copy and offer a download after submission."
          enabled={!!w.pdf}
          toggle={(on) => set({ pdf: on ? "Application" : "" })}
        >
          <Pick
            label="Document"
            items={["Application", "Quotation", "Certificate", ...(w.payment ? ["Receipt"] : [])].map(
              (v) => [v, v],
            )}
            value={w.pdf}
            set={(pdf) => set({ pdf, pdfField: "" })}
          />
          {["Quotation", "Certificate"].includes(w.pdf) && (
            <>
              <Pick
                label={w.pdf === "Quotation" ? "Total in INR" : "Recipient"}
                items={fields(options)}
                value={w.pdfField}
                set={(pdfField) => set({ pdfField })}
              />
              {!options.some((f) => f.id === w.pdfField) && (
                <small role="alert">
                  {w.pdf === "Quotation"
                    ? "Choose a number or calculation for the total."
                    : "Choose a name question."}
                </small>
              )}
            </>
          )}
          {!w.payment && <small>Enable UPI for receipts.</small>}
        </Step>
        <Step
          icon="checkbox"
          enabled={w.task}
          toggle={(task) => set({ task })}
          title="Create sales task"
          note="Add a to-do to your Draftboard tasks."
        >
          <label>
            Task title
            <input
              className="fm-input"
              maxLength={120}
              placeholder="Follow up"
              value={w.taskTitle || ""}
              onChange={(e) => set({ taskTitle: e.target.value })}
            />
          </label>
          <Pick
            label="Append to title"
            items={fields(form.fields, "Form title")}
            value={w.taskField}
            set={(taskField) => set({ taskField })}
          />
        </Step>
        <Step
          icon="responses"
          enabled
          title="Update dashboard"
          note="Track submissions and action results in Responses."
        />
      </div>
    </main>
  );
}
