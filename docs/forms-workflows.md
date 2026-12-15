# Draftboard Forms

## Set up a quotation

1. Add a required Short text question for the customer name and a required Number question for quantity.
2. Add a Calculation question named Estimated total. Choose quantity, Multiply, Fixed value, then enter the unit price. Calculations round to two decimal places at each step.
3. To personalize a question, expand Add display rule and pick an earlier answer. Recheck the rule after moving or deleting a question.
4. In Design, choose One question at a time, enter a brand name and choose a font, corners, color, background and header.
5. Open Workflow. Every submission goes to Responses. To copy answers into a Draftboard database, choose it under Also copy to and match questions to text, date or number columns.
6. Enable Generate PDF, choose Quotation and select Estimated total. Enable Create sales task and append the customer's name. The task belongs to the form owner.
7. Check both paths in Preview. Preview skips checkout and all writes. Changes to a live form autosave, so unpublish before editing if you want to test privately.
8. Open Responses for the seven-day chart, answer breakdown, downloads and workflow outcomes. Updates run every ten seconds while visible.

PDFs are generated at submission. A missing total or recipient skips the corresponding PDF. Receipts require a captured payment. PDF text uses a standard Western Latin font. Keep original answers in Responses for other scripts.

## Optional provider settings

Configure the server environment and restart the app. Local placeholders are in the ignored .env file. Only the Clerk user ID in FORMS_OWNER_ID can use these shared credentials. Leave the payment switch off for other users.

```dotenv
FORMS_OWNER_ID=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

### UPI

Use [Razorpay Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) in test mode first. Enable UPI and automatic capture on your account. Subscribe to payment.captured at `https://YOUR_HOST/api/f/payment/razorpay` with the webhook secret. Set a fixed INR amount in Workflow. Question answers cannot change the checkout amount.

A pending checkout stores a snapshot of the form and answers with a 48-hour MongoDB TTL index. Both the signed checkout callback and the signed webhook use the same response ID. Verify capture and the response in test mode before switching keys. If a payment appears in Razorpay without a response, reconcile it before requesting another payment.

## Operations

Workflow steps run in a fixed sequence in the submission request. A failed optional action leaves the saved response available. Check failed or stuck actions in Responses and reconcile manually. There is no background retry queue. Before exposing a high-volume public form, configure request limits for public submissions at your hosting provider.
