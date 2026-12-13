import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Folder } from "../../../models/Folder";

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get("workspaceId");

    const filter = workspaceId && mongoose.Types.ObjectId.isValid(workspaceId)
      ? { workspaceId }
      : { createdBy: userId };

    const folders = await Folder.find(filter).sort({ name: 1 }).lean();
    return NextResponse.json({
      folders: folders.map((f) => ({
        id: f._id.toString(),
        name: f.name,
        workspaceId: f.workspaceId?.toString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/folders error:", error);
    return NextResponse.json({ error: "Failed to load folders" }, { status: 500 });
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";
    const workspaceId = body?.workspaceId;

    if (!name || !workspaceId || !mongoose.Types.ObjectId.isValid(workspaceId)) {
      return NextResponse.json(
        { error: "Folder name and valid workspaceId required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const folder = await Folder.create({
      workspaceId,
      name,
      createdBy: userId,
    });

    return NextResponse.json(
      {
        folder: {
          id: folder._id.toString(),
          name: folder.name,
          workspaceId: folder.workspaceId.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/folders error:", error);
    return NextResponse.json({ error: "Failed to create folder" }, { status: 500 });
  }
}
