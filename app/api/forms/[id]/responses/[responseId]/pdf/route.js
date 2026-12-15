import { auth } from "@clerk/nextjs/server";
import { connectToDatabase } from "../../../../../../../lib/mongodb";
import { Form } from "../../../../../../../models/Form";
import { FormResponse } from "../../../../../../../models/FormResponse";

export async function GET(request, context) {
  const { userId } = await auth();
  const { id, responseId } = await context.params;
  if (!userId || ![id, responseId].every((s) => /^[a-f\d]{24}$/i.test(s)))
    return new Response(null, { status: 403 });
  await connectToDatabase();
  if (!(await Form.exists({ _id: id, userId }))) return new Response(null, { status: 404 });
  const row = await FormResponse.findOne({ _id: responseId, formId: id }).select("+pdf");
  if (!row?.pdf) return new Response(null, { status: 404 });
  return new Response(row.pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="response-' + responseId + '.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
