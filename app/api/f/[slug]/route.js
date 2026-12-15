import { quotation, shouldRun } from "../../../../lib/workflowOptions";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Form } from "../../../../models/Form";
import { FormOrder } from "../../../../models/FormOrder";
import { evaluateForm, paise, ruleIssue } from "../../../../lib/formRules";
import { saveSubmission } from "../../../../lib/formWorkflow";
import { captured, razorpay, verifySignature, integrationStatus } from "../../../../lib/formProviders";

export async function GET(_request, context) {
  const { slug } = await context.params;
  try {
    await connectToDatabase();
    const form = await Form.findOne({ slug, published: true }).lean();
    if (!form) {
      return NextResponse.json({ error: "Form not found or unpublished" }, { status: 404 });
    }
    return NextResponse.json({
      form: {
        title: form.title,
        description: form.description || "",
        slug: form.slug,
        themeColor: form.themeColor || "#2f55ff",
        bgTemplate: form.bgTemplate || "dots",
        submitLabel: form.submitLabel || "Submit response",
        thankYouMessage:
          form.thankYouMessage || "Thank you for submitting this form. Your response has been recorded.",
        design: form.design,
        workflow: form.workflow?.payment ? { payment: true, price: form.workflow.price } : {},
        fields: form.fields || [],
      },
    });
  } catch (error) {
    console.error("GET /api/f/[slug] error:", error);
    return NextResponse.json({ error: "Failed to load form" }, { status: 500 });
  }
}

export async function POST(request, context) {
  const { slug } = await context.params;
  try {
    const body = await request.json();
    await connectToDatabase();
    const form = await Form.findOne(body?.proof ? { slug } : { slug, published: true }).lean();
    if (!form) {
      return NextResponse.json({ error: "Form not found or closed" }, { status: 404 });
    }

    const reject = (error, status = 400) => NextResponse.json({ error }, { status });
    const result = (row) =>
      NextResponse.json(
        {
          ok: true,
          pdf: row.ownerOnly ? undefined : row.pdf?.toString("base64"),
          pdfType: row.pdfType,
          processing: row.actions.includes("Processing"),
        },
        { status: 201 },
      );
    if (body?.proof) {
      const {
        razorpay_payment_id: id,
        razorpay_order_id: orderId,
        razorpay_signature: signature,
      } = body.proof;
      if (
        !integrationStatus(form.userId).payment ||
        !/^pay_[a-zA-Z0-9]+$/.test(id) ||
        typeof orderId !== "string"
      )
        return reject("Invalid payment");
      const order = await FormOrder.findOne({ formId: form._id, orderId }).lean();
      if (!order || !verifySignature(order.orderId + "|" + id, signature, process.env.RAZORPAY_KEY_SECRET))
        return reject("Unable to verify payment.");
      const payment = await razorpay("payments/" + id);
      if (payment.id !== id || !captured(payment, order))
        return reject("UPI capture has not been confirmed. Retry verification.", 409);
      return result(await saveSubmission(order.snapshot, order.answers, order, payment));
    }
    if (form.fields.some((f, i) => ruleIssue(f, form.fields.slice(0, i))))
      return reject("The form owner needs to finish configuring question rules.");
    const { answers, errors } = evaluateForm(form.fields, body?.answers);
    if (Object.keys(errors).length) return reject(Object.values(errors)[0]);
    if (JSON.stringify(answers).length > 100000) return reject("Please shorten your answers.");
    const flow = form.workflow;
    if (flow?.pdf === "Quotation" && flow.quote?.itemized && shouldRun(flow, "pdf", answers)) {
      const { error, invalidQuantity } = quotation(flow, answers);
      if (invalidQuantity && Object.hasOwn(answers, invalidQuantity)) return reject(error);
    }
    if (form.workflow?.payment) {
      const amount = paise(form.workflow.price);
      if (!amount || !integrationStatus(form.userId).payment)
        return reject("UPI checkout is not configured.", 503);
      const checkout = await razorpay("orders", { amount, currency: "INR" });
      await FormOrder.create({ formId: form._id, orderId: checkout.id, amount, answers, snapshot: form });
      return NextResponse.json({
        checkout: {
          key: process.env.RAZORPAY_KEY_ID,
          order_id: checkout.id,
          amount,
          currency: "INR",
          name: form.title,
        },
      });
    }
    return result(await saveSubmission(form, answers));
  } catch (error) {
    console.error("Submission failed", error.name);
    return NextResponse.json({ error: "Unable to complete submission." }, { status: 500 });
  }
}
