import { actionOrder, shouldRun, quotation } from "./workflowOptions.js";
import { Database } from "../models/Database.js";
async function appendRow(form, row) {
  const { databaseId, mapping } = form.workflow;
  const id = "response-" + row._id;
  const filter = { _id: databaseId, userId: form.userId };
  const database = await Database.findOne(filter).select("columns").lean();
  if (!database) throw Error("Database missing");
  const cells = {};
  for (const { column, field } of mapping || []) {
    const col = database.columns.find((c) => c.id === column);
    if (
      !col ||
      !/^[a-zA-Z0-9_-]+$/.test(column) ||
      column in Object.prototype ||
      !Object.hasOwn(row.answers, field)
    )
      continue;
    const value = row.answers[field];
    if (col.type === "number" && Number.isFinite(Number(value))) cells[column] = Number(value);
    if (col.type === "text") cells[column] = Array.isArray(value) ? value.join(", ") : String(value);
    if (col.type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value)) cells[column] = value;
  }
  if (!Object.keys(cells).length) throw Error("Empty mapping");
  const result = await Database.updateOne(
    { ...filter, "rows.id": { $ne: id } },
    { $push: { rows: { id, cells } } },
  );
  if (!result.modifiedCount) throw Error("Row not saved");
}

import { formPdf } from "./formPdf.js";
import { FormResponse } from "../models/FormResponse.js";
import { Task } from "../models/Task.js";

export async function runActions(
  form,
  row,
  { append = appendRow, generate = formPdf, task = (options) => Task.create(options) } = {},
) {
  const flow = form.workflow || {};
  const actions = [];
  const updates = { actions };
  for (const key of actionOrder(flow.order)) {
    if (!(key === "database" ? flow.databaseId : flow[key])) continue;
    if (!shouldRun(flow, key, row.answers)) {
      actions.push({ database: "Database copy", pdf: "PDF", task: "Task" }[key] + " skipped by rule");
      continue;
    }
    if (key === "database") {
      try {
        await append(form, row);
        actions.push("Row added");
      } catch {
        actions.push("Database copy failed");
      }
    }
    if (key === "pdf") {
      const value = row.answers[flow.pdfField];
      if (
        (flow.pdf === "Receipt" && !row.payment?.id) ||
        (flow.pdf === "Quotation" && quotation(flow, row.answers).error) ||
        (flow.pdf === "Certificate" && !value)
      )
        actions.push("PDF skipped");
      else
        try {
          updates.pdf = await generate(form, row);
          updates.ownerOnly = !!flow.ownerOnly;
          updates.pdfType = flow.pdf;
          actions.push("PDF ready");
        } catch {
          actions.push("PDF failed");
        }
    }
    if (key === "task") {
      try {
        const detail = row.answers[flow.taskField];
        await task({
          userId: form.userId,
          sourceResponseId: row._id,
          sourceType: "form",
          priority: flow.priority || "medium",
          status: flow.taskStatus || "todo",
          dueDate:
            flow.dueDays != null
              ? new Date(row.createdAt.getTime() + flow.dueDays * 86400000).toISOString().slice(0, 10)
              : "",
          sourceTitle: form.title,
          title: ((flow.taskTitle?.trim() || "Follow up") + " - " + (detail || form.title)).slice(0, 240),
        });
        actions.push("Task created");
      } catch {
        actions.push("Task failed");
      }
    }
  }
  return updates;
}

export async function saveSubmission(form, answers, order, payment) {
  // Both checkout and webhook may arrive. Only the winner of this insert runs actions.
  let row;
  try {
    row = await FormResponse.create({
      formId: form._id,
      answers,
      actions: ["Processing"],
      ...(order
        ? { _id: order._id, payment: { amount: order.amount, id: payment.id, order: order.orderId } }
        : {}),
    });
  } catch (error) {
    if (!order || error.code !== 11000) throw error;
    const existing = await FormResponse.findOne({
      _id: order._id,
      formId: form._id,
      "payment.id": payment.id,
    }).select("+pdf");
    if (!existing) throw error;
    return existing;
  }
  const updates = await runActions(form, row);
  row.set(updates);
  await row.save();
  return row;
}
