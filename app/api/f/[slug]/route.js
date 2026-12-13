import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Form } from "../../../../models/Form";
import { FormResponse } from "../../../../models/FormResponse";

export async function GET(_request, context) {
  const { slug } = await context.params;
  try {
    await connectToDatabase();
    const form = await Form.findOne({ slug, published: true }).lean();
    if (!form) {
      return NextResponse.json(
        { error: "Form not found or unpublished" },
        { status: 404 }
      );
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
          form.thankYouMessage ||
          "Thank you for submitting this form. Your response has been recorded.",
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
    const form = await Form.findOne({ slug, published: true }).lean();
    if (!form) {
      return NextResponse.json(
        { error: "Form not found or closed" },
        { status: 404 }
      );
    }

    const answers = body?.answers && typeof body.answers === "object" ? body.answers : {};

    // Basic required field validation
    for (const field of form.fields || []) {
      if (field.required) {
        const val = answers[field.id];
        if (
          val === undefined ||
          val === null ||
          (typeof val === "string" && !val.trim()) ||
          (Array.isArray(val) && val.length === 0)
        ) {
          return NextResponse.json(
            { error: `"${field.label}" is required` },
            { status: 400 }
          );
        }
      }
    }

    await FormResponse.create({ formId: form._id, answers });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/f/[slug] error:", error);
    return NextResponse.json(
      { error: "Failed to submit response" },
      { status: 500 }
    );
  }
}
