import { createHmac, timingSafeEqual } from "node:crypto";

export function integrationStatus(userId, env = process.env) {
  const owner = !!userId && userId === env.FORMS_OWNER_ID;
  return {
    payment: !!(owner && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET),
  };
}

export function verifySignature(data, signature, secret) {
  if (!secret || typeof signature !== "string" || !/^[a-f\d]{64}$/i.test(signature)) return false;
  return timingSafeEqual(createHmac("sha256", secret).update(data).digest(), Buffer.from(signature, "hex"));
}

export async function razorpay(path, body) {
  const credentials = process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET;
  const result = await fetch("https://api.razorpay.com/v1/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: "Basic " + Buffer.from(credentials).toString("base64"),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!result.ok) throw Error("Checkout unavailable");
  return result.json();
}

export function captured(payment, order) {
  return (
    payment?.order_id === order.orderId &&
    payment.status === "captured" &&
    payment.currency === "INR" &&
    payment.method === "upi" &&
    payment.amount === order.amount &&
    !payment.amount_refunded
  );
}
