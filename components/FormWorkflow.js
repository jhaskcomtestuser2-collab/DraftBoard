export { default as Workflow } from "./WorkflowEditor";
import { numeric, ruleIssue } from "../lib/formRules";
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
