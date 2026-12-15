import { auth } from "@clerk/nextjs/server";
import { BLANK_FORM, FORM_PRESETS } from "../../../lib/formTemplates";
import mongoose from "mongoose";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Form } from "../../../models/Form";
import { FormResponse } from "../../../models/FormResponse";

function makeSlug(title) {
  const base = String(title || "form")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  const rand = crypto.randomBytes(3).toString("hex");
  return `${base || "form"}-${rand}`;
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectToDatabase();
    const forms = await Form.find({ userId }).sort({ updatedAt: -1 }).lean();
    const ids = forms.map((f) => f._id);
    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const counts = await FormResponse.aggregate([
      { $match: { formId: { $in: ids } } },
      {
        $group: {
          _id: "$formId",
          count: { $sum: 1 },
          lastResponseAt: { $max: "$createdAt" },
          weekCount: { $sum: { $cond: [{ $gte: ["$createdAt", weekStart] }, 1, 0] } },
        },
      },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c]));

    return NextResponse.json({
      forms: forms.map((f) => ({
        id: f._id.toString(),
        title: f.title,
        description: f.description,
        slug: f.slug,
        published: f.published,
        fieldCount: (f.fields || []).length,
        responseCount: countMap.get(f._id.toString())?.count || 0,
        weekCount: countMap.get(f._id.toString())?.weekCount || 0,
        lastResponseAt: countMap.get(f._id.toString())?.lastResponseAt || null,
        themeColor: f.themeColor,
        bgTemplate: f.bgTemplate,
        updatedAt: f.updatedAt,
      })),
    });
  } catch (error) {
    console.error("GET /api/forms error:", error);
    return NextResponse.json({ error: "Failed to load forms" }, { status: 500 });
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 160)
        : "Untitled Form";

    await connectToDatabase();
    let source;
    if (body?.duplicateId) {
      if (!mongoose.isObjectIdOrHexString(body.duplicateId)) {
        return NextResponse.json({ error: "Invalid form ID" }, { status: 400 });
      }
      source = await Form.findOne({ _id: body.duplicateId, userId }).lean();
      if (!source) return NextResponse.json({ error: "Form not found" }, { status: 404 });
    } else if (body?.templateId) {
      source = [BLANK_FORM, ...FORM_PRESETS].find((p) => p.id === body.templateId);
      if (!source) return NextResponse.json({ error: "Unknown form template" }, { status: 400 });
    }
    const created = await Form.create({
      userId,
      title,
      description: source?.description ?? "Please fill out this short survey.",
      slug: makeSlug(title),
      published: !source,
      themeColor: source?.themeColor,
      bgTemplate: source?.bgTemplate,
      submitLabel: source?.submitLabel,
      thankYouMessage: source?.thankYouMessage,
      design: source?.design,
      workflow: source?.workflow,
      fields: (source?.fields ?? FORM_PRESETS[0].fields.slice(0, 2)).map((field) => ({
        ...field,
        id: field.id || "f-" + crypto.randomUUID(),
      })),
    });

    return NextResponse.json(
      {
        form: {
          id: created._id.toString(),
          title: created.title,
          slug: created.slug,
          published: created.published,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/forms error:", error);
    return NextResponse.json({ error: "Failed to create form" }, { status: 500 });
  }
}
