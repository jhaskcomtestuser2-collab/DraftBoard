import { auth } from "@clerk/nextjs/server";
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
    const counts = await FormResponse.aggregate([
      { $match: { formId: { $in: ids } } },
      { $group: { _id: "$formId", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    return NextResponse.json({
      forms: forms.map((f) => ({
        id: f._id.toString(),
        title: f.title,
        description: f.description,
        slug: f.slug,
        published: f.published,
        fieldCount: (f.fields || []).length,
        responseCount: countMap.get(f._id.toString()) || 0,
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
    const created = await Form.create({
      userId,
      title,
      description: "Please fill out this short survey.",
      slug: makeSlug(title),
      published: true,
      fields: [
        {
          id: `f-${crypto.randomBytes(3).toString("hex")}`,
          type: "short_text",
          label: "Full Name",
          placeholder: "Your name",
          required: true,
          options: [],
        },
        {
          id: `f-${crypto.randomBytes(3).toString("hex")}`,
          type: "email",
          label: "Email Address",
          placeholder: "you@example.com",
          required: true,
          options: [],
        },
      ],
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
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/forms error:", error);
    return NextResponse.json({ error: "Failed to create form" }, { status: 500 });
  }
}
