import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";

export async function POST(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const original = await WorkspaceFile.findOne({ _id: id, userId }).lean();
    if (!original) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const copy = await WorkspaceFile.create({
      userId,
      title: `${original.title} (Copy)`.slice(0, 160),
      type: original.type,
      content: original.content,
    });

    return NextResponse.json(
      {
        file: {
          id: copy._id.toString(),
          title: copy.title,
          type: copy.type,
          createdAt: copy.createdAt,
          updatedAt: copy.updatedAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/files/[id]/duplicate error:", error);
    return NextResponse.json(
      { error: "Failed to duplicate file" },
      { status: 500 }
    );
  }
}
