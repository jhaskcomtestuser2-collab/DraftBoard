import Decimal from "decimal.js";
import { matches, numeric } from "./formRules.js";

export const styles = [
  ["Ledger", "#2254bc", "Helvetica"],
  ["Heritage", "#936526", "Times-Roman"],
  ["Summit", "#14765d", "Helvetica"],
  ["Ribbon", "#933b63", "Times-Roman"],
  ["Orbit", "#6946b8", "Helvetica"],
  ["Studio", "#ca592e", "Courier"],
  ["Nocturne", "#233757", "Times-Roman"],
  ["Contour", "#12758a", "Helvetica"],
];
export function actionOrder(order = []) {
  const actions = ["database", "pdf", "task"];
  return [
    ...new Set([...(Array.isArray(order) ? order : []).filter((k) => actions.includes(k)), ...actions]),
  ];
}
export function shouldRun(flow, key, answers) {
  const rule = flow[key + "Rule"];
  return !rule?.field || (Object.hasOwn(answers, rule.field) && matches(rule, answers));
}
export function quotation(flow, answers) {
  const q = flow.quote || {};
  const items = q.itemized
    ? q.items || []
    : [{ name: q.service || "Service", rate: answers[flow.pdfField] }];
  const valid = (n) => /^\d{1,10}(\.\d{1,2})?$/.test(String(n));
  if (!items.length || items.length > 8) return { error: "Add one to eight line items." };
  let base = new Decimal(0);
  const lines = [];
  for (const item of items) {
    const qty = item.quantity ? answers[item.quantity] : "1";
    if (!item.name?.trim() || !valid(item.rate))
      return { error: "Enter an item description and a non-negative INR price with up to two decimals." };
    if (!valid(qty) || Number(qty) <= 0 || Number(qty) > 999999)
      return {
        invalidQuantity: item.quantity,
        error: "Enter a positive quantity up to 999999 with up to two decimals for " + item.name + ".",
      };
    const amount = new Decimal(item.rate).times(qty).toDecimalPlaces(2);
    base = base.plus(amount);
    lines.push({
      name: item.name,
      qty: String(qty),
      rate: new Decimal(item.rate).toFixed(2),
      amount: amount.toFixed(2),
    });
  }
  if (![q.discount || 0, q.tax || 0].every((n) => valid(n) && Number(n) <= 100))
    return { error: "Discount and tax must each be between 0 and 100%." };
  const discount = base
    .times(q.discount || 0)
    .div(100)
    .toDecimalPlaces(2);
  const tax = base
    .minus(discount)
    .times(q.tax || 0)
    .div(100)
    .toDecimalPlaces(2);
  return {
    lines,
    subtotal: base.toFixed(2),
    discount: discount.toFixed(2),
    tax: tax.toFixed(2),
    total: base.minus(discount).plus(tax).toFixed(2),
  };
}

export function sampleAnswers(form) {
  const w = form.workflow || {},
    q = w.quote || {};
  const answers = Object.fromEntries(
    form.fields.map((f) => [
      f.id,
      numeric(f)
        ? "2"
        : f.type === "email"
          ? "alex@example.com"
          : f.type === "date"
            ? "2026-10-21"
            : f.options?.[0] || "Sample answer",
    ]),
  );
  if (w.pdf === "Certificate" && w.pdfField) answers[w.pdfField] = "Alex Morgan";
  if (w.pdf === "Quotation" && w.pdfField && !q.itemized) answers[w.pdfField] = "2500.00";
  if (w.pdf === "Quotation" && q.customer) answers[q.customer] = "Alex Morgan";
  return answers;
}
