import { Database } from "../../../../models/Database";
import { FormOrder } from "../../../../models/FormOrder";
import { integrationStatus } from "../../../../lib/formProviders";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Form } from "../../../../models/Form";
import { FormResponse } from "../../../../models/FormResponse";

export async function GET(request, context) {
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

    const origin = new URL(request.url).origin;
    return NextResponse.json({
      form: {
        id: form._id.toString(),
        title: form.title,
        description: form.description || "",
        slug: form.slug,
        published: Boolean(form.published),
        themeColor: form.themeColor || "#2f55ff",
        bgTemplate: form.bgTemplate || "dots",
        submitLabel: form.submitLabel || "Submit response",
        thankYouMessage:
          form.thankYouMessage || "Thank you for submitting this form. Your response has been recorded.",
        databases: (await Database.find({ userId }).select("title columns").lean()).map((db) => ({
          id: String(db._id),
          title: db.title,
          columns: db.columns,
        })),
        integrations: integrationStatus(userId),
        design: form.design || {},
        workflow: form.workflow || {},
        fields: form.fields || [],
        publicUrl: `${origin}/f/${form.slug}`,
        updatedAt: form.updatedAt,
      },
    });
  } catch (error) {
    console.error("GET /api/forms/[id] error:", error);
    return NextResponse.json({ error: "Failed to load form" }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid form ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const updates = {};
    if (typeof body?.title === "string" && body.title.trim()) {
      updates.title = body.title.trim().slice(0, 160);
    }
    if (typeof body?.description === "string") {
      updates.description = body.description.slice(0, 1000);
    }
    if (typeof body?.published === "boolean") {
      updates.published = body.published;
    }
    if (typeof body?.themeColor === "string") {
      updates.themeColor = body.themeColor.slice(0, 20);
    }
    if (typeof body?.bgTemplate === "string") {
      updates.bgTemplate = body.bgTemplate.slice(0, 32);
    }
    if (typeof body?.submitLabel === "string" && body.submitLabel.trim()) {
      updates.submitLabel = body.submitLabel.trim().slice(0, 60);
    }
    if (typeof body?.thankYouMessage === "string") {
      updates.thankYouMessage = body.thankYouMessage.slice(0, 400);
    }
    if (Array.isArray(body?.fields)) {
      const ids = body.fields.map((f) => f?.id);
      if (
        ids.length > 200 ||
        new Set(ids).size !== ids.length ||
        ids.some(
          (id) => typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(id) || id in Object.prototype,
        )
      )
        return NextResponse.json({ error: "Invalid field IDs" }, { status: 400 });
      updates.fields = body.fields;
    }

    await connectToDatabase();
    if (body.design) updates.design = body.design;
    if (body.workflow) updates.workflow = body.workflow;
    const updated = await Form.findOneAndUpdate(
      { _id: id, userId },
      { $set: updates },
      { returnDocument: "after", runValidators: true },
    ).lean();
    if (!updated) return NextResponse.json({ error: "Form not found" }, { status: 404 });

    return NextResponse.json({ ok: true, updatedAt: updated.updatedAt });
  } catch (error) {
    console.error("PATCH /api/forms/[id] error:", error);
    return NextResponse.json({ error: "Failed to update form" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid form ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const deleted = await Form.findOneAndDelete({ _id: id, userId }).lean();
    if (!deleted) return NextResponse.json({ error: "Form not found" }, { status: 404 });
    await FormOrder.deleteMany({ formId: id });
    await FormResponse.deleteMany({ formId: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/forms/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete form" }, { status: 500 });
  }
}
