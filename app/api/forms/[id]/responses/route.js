import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { Form } from "../../../../../models/Form";
import { FormResponse } from "../../../../../models/FormResponse";

export async function GET(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid form ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const form = await Form.findOne({ _id: id, userId }).lean();
    if (!form) return NextResponse.json({ error: "Form not found" }, { status: 404 });

    const responses = await FormResponse.find({ formId: id }).sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      fields: form.fields || [],
      responses: responses.map((r) => ({
        id: r._id.toString(),
        actions: r.actions,
        pdfType: r.pdfType,
        payment: r.payment,
        answers: r.answers || {},
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET responses error:", error);
    return NextResponse.json({ error: "Failed to load responses" }, { status: 500 });
  }
}
