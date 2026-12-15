import Decimal from "decimal.js";
export const answered = (v) => (Array.isArray(v) ? v.length > 0 : !!String(v ?? "").trim());
export const numeric = (f) => ["number", "rating", "calculated"].includes(f.type);

export function matches(condition, answers) {
  if (!condition?.field) return true;
  const source = answers[condition.field];
  if (!answered(source)) return false;
  if (condition.op === "answered") return true;
  const target = condition.value;
  if (!answered(target)) return false;
  if (condition.op === "gt") return Number(source) > Number(target);
  if (condition.op === "lt") return Number(source) < Number(target);
  const equal = Array.isArray(source) ? source.includes(target) : String(source) === target;
  return condition.op === "ne" ? !equal : equal;
}

function calculate(rule, answers, numbers) {
  if (!rule || !numbers.has(rule.left) || (rule.right && !numbers.has(rule.right))) return "";
  const a = answers[rule.left],
    b = rule.right ? answers[rule.right] : rule.constant;
  if (!answered(a) || !answered(b)) return "";
  if (!Number.isFinite(Number(a)) || !Number.isFinite(Number(b))) return "";
  const left = new Decimal(a);
  const n =
    rule.op === "+"
      ? left.plus(b)
      : rule.op === "-"
        ? left.minus(b)
        : rule.op === "*"
          ? left.times(b)
          : rule.op === "/"
            ? left.div(b)
            : null;
  return n?.isFinite() && n.abs().lt(1e12) ? n.toFixed(2) : "";
}

// Evaluate in display order. Only already-visible, validated answers are available to later rules.
export function evaluateForm(fields, input = {}) {
  const answers = Object.create(null),
    errors = Object.create(null),
    visible = [],
    numbers = new Set();
  for (const f of fields) {
    if (!matches(f.condition, answers)) continue;
    visible.push(f);
    if (numeric(f)) numbers.add(f.id);
    const value = f.type === "calculated" ? calculate(f.formula, answers, numbers) : input?.[f.id];
    if (!answered(value)) {
      if (f.required) errors[f.id] = "Please complete “" + f.label + "”.";
      continue;
    }
    let valid = typeof value === "string" && value.length <= 10000;
    if (f.type === "checkbox")
      valid =
        Array.isArray(value) &&
        value.length <= f.options.length &&
        value.every((x) => f.options.includes(x));
    if (["radio", "select"].includes(f.type)) valid = valid && f.options.includes(value);
    if (f.type === "number")
      valid =
        valid && /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value));
    if (f.type === "rating") valid = valid && /^[1-5]$/.test(value);
    if (f.type === "date")
      valid =
        valid &&
        /^\d{4}-\d\d-\d\d$/.test(value) &&
        Number.isFinite(Date.parse(value)) &&
        new Date(value).toISOString().startsWith(value);
    if (f.type === "email") valid = valid && /^[^\s@]+@[^\s@]+$/.test(value);
    if (!valid) errors[f.id] = "Check your answer for “" + f.label + "”.";
    else answers[f.id] = value;
  }
  return { answers, errors, visible };
}

export function paise(price) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(String(price))) return 0;
  const amount = Math.round(Number(price) * 100);
  return amount >= 100 ? amount : 0;
}

export function ruleIssue(field, previous) {
  const { condition, formula } = field;
  if (condition?.field) {
    const source = previous.find((f) => f.id === condition.field);
    if (!source) return "Choose an earlier question for this rule.";
    if (
      condition.op !== "answered" &&
      (!answered(condition.value) || (source.options?.length && !source.options.includes(condition.value)))
    )
      return "Choose a comparison value.";
  }
  if (field.type === "calculated") {
    const ids = previous.filter(numeric).map((f) => f.id);
    if (
      !ids.includes(formula?.left) ||
      !["+", "-", "*", "/"].includes(formula.op) ||
      (formula.right
        ? !ids.includes(formula.right)
        : !answered(formula.constant) ||
          !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(formula.constant) ||
          !Number.isFinite(Number(formula.constant)) ||
          (formula.op === "/" && !Number(formula.constant)))
    )
      return "Choose a number and a valid second value.";
  }
  return "";
}
