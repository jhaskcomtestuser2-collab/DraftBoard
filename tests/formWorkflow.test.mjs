import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { evaluateForm, paise, ruleIssue } from "../lib/formRules.js";
import { verifySignature, captured } from "../lib/formProviders.js";
import { runActions, saveSubmission } from "../lib/formWorkflow.js";
import { FormResponse } from "../models/FormResponse.js";
import { Form } from "../models/Form.js";
const fields = [
  { id: "qty", type: "number", label: "Quantity", required: true },
  { id: "total", type: "calculated", label: "Total", formula: { left: "qty", op: "*", constant: "12.50" } },
  {
    id: "name",
    type: "short_text",
    label: "Name",
    required: true,
    condition: { field: "qty", op: "gt", value: "2" },
  },
];
const form = {
  title: "Booking",
  userId: "owner",
  fields,
  workflow: {
    pdf: "Quotation",
    pdfField: "total",
    task: true,
    taskField: "name",
    databaseId: "sample",
  },
};
const row = { answers: { qty: "4", total: "50.00", name: "Dev" }, createdAt: new Date(), _id: "demo" };
test("server computes totals, omits stale answers and enforces visible requirements", () => {
  const result = evaluateForm(fields, { qty: "2", name: "hidden", extra: "injected", total: "0" });
  assert.deepEqual({ ...result.answers }, { qty: "2", total: "25.00" });
  assert.equal(Object.keys(result.errors).length, 0);
  assert.ok(evaluateForm(fields, { qty: "3" }).errors.name);
  assert.ok(evaluateForm(fields, { qty: "Infinity" }).errors.qty);
  assert.ok(ruleIssue(fields[1], []));
  assert.equal(ruleIssue(fields[1], fields.slice(0, 1)), "");
});
test("choice validation and multi-select branching", () => {
  const items = [
    { id: "plan", type: "checkbox", options: ["A", "B"] },
    { ...fields[2], condition: { field: "plan", op: "eq", value: "B" } },
  ];
  assert.ok(evaluateForm(items, { plan: ["B"] }).errors.name);
  assert.ok(evaluateForm(items, { plan: ["C"] }).errors.plan);
});
test("model retains question rules and mapping across saves", async () => {
  const saved = new Form({
    ...form,
    slug: "booking",
    workflow: { ...form.workflow, mapping: [{ field: "name", column: "title" }] },
  });
  await saved.validate();
  assert.equal(saved.fields[1].formula.constant, "12.50");
  assert.equal(saved.workflow.mapping[0].field, "name");
});
test("actions run in order and failures are isolated", async () => {
  const calls = [];
  const result = await runActions(form, row, {
    append: () => calls.push("db"),
    generate: () => {
      calls.push("pdf");
      throw Error();
    },
    task: (task) => calls.push(task.title),
  });
  assert.deepEqual(calls, ["db", "pdf", "Follow up - Dev"]);
  assert.deepEqual(result.actions, ["Row added", "PDF failed", "Task created"]);
});
test("automatic PDF types and receipt guard", async () => {
  for (const pdf of ["Quotation", "Certificate", "Receipt", "Application"]) {
    const result = await runActions(
      { ...form, workflow: { pdf, pdfField: pdf === "Certificate" ? "name" : "total" } },
      { ...row, payment: { id: "pay_1", amount: 5000 } },
    );
    assert.equal(result.pdf?.subarray(0, 5).toString(), "%PDF-");
    assert.match(result.pdf.toString("latin1"), /%%EOF/);
  }
  assert.deepEqual((await runActions({ ...form, workflow: { pdf: "Receipt" } }, row)).actions, [
    "PDF skipped",
  ]);
});
test("UPI amount, signature, currency, order and capture checks", () => {
  assert.equal(paise("49.05"), 4905);
  for (const price of ["0", "-20", "0.99", "1.123", "NaN"]) assert.equal(paise(price), 0);
  const signature = createHmac("sha256", "secret").update("order|pay").digest("hex");
  assert.ok(verifySignature("order|pay", signature, "secret"));
  assert.ok(!verifySignature("order|bad", signature, "secret"));
  const order = { amount: 4905, orderId: "order" };
  const payment = { order_id: "order", amount: 4905, status: "captured", currency: "INR", method: "upi" };
  assert.ok(captured(payment, order));
  for (const bad of [
    { order_id: "b" },
    { amount: 1 },
    { currency: "USD" },
    { status: "authorized" },
    { method: "card" },
    { amount_refunded: 4905 },
  ])
    assert.ok(!captured({ ...payment, ...bad }, order));
});
test("checkout and webhook replays reuse the recorded response", async (t) => {
  const existing = { actions: ["Task created"] };
  t.mock.method(FormResponse, "create", async () => {
    throw Object.assign(new Error(), { code: 11000 });
  });
  t.mock.method(FormResponse, "findOne", () => ({ select: () => existing }));
  assert.equal(await saveSubmission(form, row.answers, { _id: "abc" }, { id: "payment" }), existing);
});
test("legacy notification settings are ignored", async () => {
  const result = await runActions({ ...form, workflow: { whatsapp: true } }, row);
  assert.deepEqual(result.actions, []);
});

test("quotation totals round decimal half cents without binary floating point drift", () => {
  const items = [fields[0], { ...fields[1], formula: { left: "qty", op: "*", constant: "1.005" } }];
  assert.equal(evaluateForm(items, { qty: "1" }).answers.total, "1.01");
});
