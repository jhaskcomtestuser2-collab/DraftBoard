import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { DATABASE_PRESETS } from "../../../lib/databasePresets";
import { connectToDatabase } from "../../../lib/mongodb";
import { Database } from "../../../models/Database";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const list = await Database.find({ userId })
      .sort({ updatedAt: -1 })
      .lean();

    return NextResponse.json({
      databases: list.map((db) => ({
        id: db._id.toString(),
        title: db.title,
        description: db.description || "",
        columnCount: (db.columns || []).length,
        rowCount: (db.rows || []).length,
        updatedAt: db.updatedAt,
        createdAt: db.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/databases error:", err);
    return NextResponse.json(
      { error: "Failed to load databases" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const preset =
      DATABASE_PRESETS.find((p) => p.id === body?.presetId) ||
      DATABASE_PRESETS[0];

    await connectToDatabase();
    const doc = await Database.create({
      userId,
      workspaceId: body?.workspaceId || null,
      title: String(body?.title || preset.title).trim().slice(0, 140),
      description: String(body?.description ?? preset.description).slice(0, 400),
      columns: preset.columns,
      rows: preset.rows,
    });

    return NextResponse.json(
      {
        database: {
          id: doc._id.toString(),
          title: doc.title,
          description: doc.description,
          columnCount: doc.columns.length,
          rowCount: doc.rows.length,
          updatedAt: doc.updatedAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/databases error:", err);
    return NextResponse.json(
      { error: "Failed to create database" },
      { status: 500 }
    );
  }
}
