import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { Form } from "../../../../../models/Form";
import { FormResponse } from "../../../../../models/FormResponse";

function csvCell(value) {
  const s = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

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

    const responses = await FormResponse.find({ formId: id })
      .sort({ createdAt: -1 })
      .lean();

    const fields = form.fields || [];
    const header = ["Submitted At", ...fields.map((f) => f.label)].map(csvCell).join(",");
    const rows = responses.map((r) => {
      const answers = r.answers || {};
      const cols = [
        new Date(r.createdAt).toISOString(),
        ...fields.map((f) => answers[f.id] ?? ""),
      ];
      return cols.map(csvCell).join(",");
    });

    const csv = [header, ...rows].join("\n");
    const safeName = (form.title || "form").toLowerCase().replace(/[^a-z0-9]+/g, "-");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}-responses.csv"`,
      },
    });
  } catch (error) {
    console.error("CSV export error:", error);
    return NextResponse.json({ error: "Failed to export CSV" }, { status: 500 });
  }
}
