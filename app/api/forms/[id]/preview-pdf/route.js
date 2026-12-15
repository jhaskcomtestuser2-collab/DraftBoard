import { auth } from "@clerk/nextjs/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { Form } from "../../../../../models/Form";
import { formPdf } from "../../../../../lib/formPdf";
import { sampleAnswers } from "../../../../../lib/workflowOptions";
import { paise } from "../../../../../lib/formRules";

export async function POST(request, context) {
  const { userId } = await auth();
  const { id } = await context.params;
  if (!userId || !/^[a-f\d]{24}$/i.test(id)) return new Response(null, { status: 403 });
  await connectToDatabase();
  const form = await Form.findOne({ _id: id, userId }).lean();
  if (!form?.workflow?.pdf) return new Response(null, { status: 404 });
  const row = {
    createdAt: new Date(),
    _id: "SAMPLE-0001",
    answers: sampleAnswers(form),
    payment: { amount: paise(form.workflow.price), id: "SAMPLE" },
    preview: true,
  };
  try {
    const data = await formPdf(form, row);
    return new Response(data, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline; filename=sample.pdf",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response(null, { status: 422 });
  }
}
