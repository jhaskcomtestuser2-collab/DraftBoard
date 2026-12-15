# Draftboard Forms

## Configure the workflow

Select a step to edit its settings. The customer submits the form, any required payment is verified, then Draftboard saves the response. Use the arrows to order Copy to database, Generate PDF and Create sales task. For each action, use When to run to select every submission or an answer condition. A skipped or missing answer never triggers a conditional action.

Map text, number or date columns to copy a response. Tasks support a title, answer suffix, priority, initial status and a deadline of 0 to 365 calendar days from submission in UTC. Open Update dashboard to edit the confirmation message. Responses refreshes every ten seconds while visible.

## Create a quotation

1. Enable Generate PDF and select Quotation. Ask who needs the quote, where to contact them and how many units they need. Add and link 3 questions creates required customer, email and quantity questions in Builder. Alternatively choose existing questions.
2. Enter up to eight items with a description and an INR price. Each item can use one fixed unit or a quantity from a number or calculation. For a form that already calculates a subtotal, choose Use a number or calculation.
3. Set optional discount and tax percentages, validity in days and terms. Each line is rounded to two decimal places. Tax applies to the discounted subtotal. The quote is independent of the fixed UPI payment.
4. Select a design and use Preview PDF for a sample. The sample uses two units for linked quantity questions or INR 2500 for a linked subtotal.

## Personalize a certificate

Select Certificate and link a full-name question. Edit the heading, introduction, achievement, signatory, role and date. The ID uses a prefix and the unique response ID. A typed signatory is display text only. The certificate is skipped when there is no name.

All four document types support eight designs, issuer, accent color, footer and download permissions. Choose Owner only to withhold the PDF from the respondent. Receipts require a captured payment. PDF text uses Western Latin fonts. Preview uses fictional answers and never runs actions. Changes autosave, so unpublish a live form before editing if you want to test privately.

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

Workflow steps run in the configured order in the submission request. A failed optional action leaves the saved response available. Check failed or stuck actions in Responses and reconcile manually. There is no background retry queue. Before exposing a high-volume public form, configure request limits for public submissions at your hosting provider.
