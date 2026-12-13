import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Database } from "../../../../models/Database";

export async function GET(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid database ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const db = await Database.findById(id).lean();
    if (!db) {
      return NextResponse.json({ error: "Database not found" }, { status: 404 });
    }
    if (db.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      database: {
        id: db._id.toString(),
        title: db.title,
        description: db.description || "",
        columns: db.columns || [],
        rows: db.rows || [],
        updatedAt: db.updatedAt,
      },
    });
  } catch (err) {
    console.error("GET /api/databases/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load database" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid database ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const existing = await Database.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Database not found" }, { status: 404 });
    }
    if (existing.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updates = {};
    if (typeof body?.title === "string") {
      updates.title = body.title.trim().slice(0, 140) || "Untitled Database";
    }
    if (typeof body?.description === "string") {
      updates.description = body.description.slice(0, 400);
    }
    if (Array.isArray(body?.columns)) {
      updates.columns = body.columns;
    }
    if (Array.isArray(body?.rows)) {
      updates.rows = body.rows;
    }

    const updated = await Database.findByIdAndUpdate(id, updates, {
      returnDocument: "after",
    }).lean();

    return NextResponse.json({
      database: {
        id: updated._id.toString(),
        title: updated.title,
        description: updated.description || "",
        columns: updated.columns || [],
        rows: updated.rows || [],
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    console.error("PATCH /api/databases/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to save database" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid database ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const existing = await Database.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Database not found" }, { status: 404 });
    }
    if (existing.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await Database.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/databases/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete database" },
      { status: 500 }
    );
  }
}
