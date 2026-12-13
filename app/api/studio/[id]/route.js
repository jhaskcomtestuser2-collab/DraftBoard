import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { DesignProject } from "../../../../models/DesignProject";

export async function GET(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const d = await DesignProject.findById(id).lean();
    if (!d) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (d.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({
      design: {
        id: d._id.toString(),
        title: d.title,
        formatId: d.formatId,
        width: d.width,
        height: d.height,
        pages: d.pages || [],
        updatedAt: d.updatedAt,
      },
    });
  } catch (err) {
    console.error("GET /api/studio/[id] error:", err);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const existing = await DesignProject.findById(id).lean();
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (existing.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updates = {};
    if (typeof body?.title === "string") {
      updates.title = body.title.trim().slice(0, 140) || "Untitled Design";
    }
    if (typeof body?.formatId === "string") updates.formatId = body.formatId;
    if (typeof body?.width === "number") updates.width = body.width;
    if (typeof body?.height === "number") updates.height = body.height;
    if (Array.isArray(body?.pages)) updates.pages = body.pages;

    const updated = await DesignProject.findByIdAndUpdate(id, updates, {
      returnDocument: "after",
    }).lean();

    return NextResponse.json({
      design: {
        id: updated._id.toString(),
        title: updated.title,
        formatId: updated.formatId,
        width: updated.width,
        height: updated.height,
        pages: updated.pages || [],
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    console.error("PATCH /api/studio/[id] error:", err);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const existing = await DesignProject.findById(id).lean();
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (existing.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await DesignProject.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/studio/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
