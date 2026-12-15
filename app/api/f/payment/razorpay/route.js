import { connectToDatabase } from "../../../../../lib/mongodb";
import { verifySignature, captured, integrationStatus } from "../../../../../lib/formProviders";
import { saveSubmission } from "../../../../../lib/formWorkflow";
import { FormOrder } from "../../../../../models/FormOrder";
import { Form } from "../../../../../models/Form";

export async function POST(request) {
  const raw = await request.text();
  if (
    !verifySignature(raw, request.headers.get("x-razorpay-signature"), process.env.RAZORPAY_WEBHOOK_SECRET)
  )
    return new Response(null, { status: 403 });
  const event = JSON.parse(raw);
  if (event.event === "payment.captured") {
    const payment = event.payload.payment.entity;
    await connectToDatabase();
    const order = await FormOrder.findOne({ orderId: payment.order_id }).lean();
    if (
      order &&
      captured(payment, order) &&
      integrationStatus(order.snapshot.userId).payment &&
      (await Form.exists({ _id: order.formId, userId: order.snapshot.userId }))
    ) {
      await saveSubmission(order.snapshot, order.answers, order, payment);
    }
  }
  return Response.json({ ok: true });
}
