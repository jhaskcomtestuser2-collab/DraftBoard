import { auth, currentUser } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { canEditRole, getFileAccess } from "../../../../../lib/fileAccess";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { DocumentVersion } from "../../../../../models/DocumentVersion";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";

export async function GET(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const file = await WorkspaceFile.findById(id).lean();
    const user = await currentUser();
    const role = await getFileAccess(file, userId, user?.emailAddresses?.[0]?.emailAddress || "");
    if (!role) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const versions = await DocumentVersion.find({ fileId: id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return NextResponse.json({
      versions: versions.map((v) => ({
        id: v._id.toString(),
        label: v.label,
        title: v.title,
        authorName: v.authorName,
        contentLength: typeof v.content === "string" ? v.content.length : 0,
        createdAt: v.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET versions error:", error);
    return NextResponse.json({ error: "Failed to load versions" }, { status: 500 });
  }
}

export async function POST(request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const file = await WorkspaceFile.findById(id).lean();
    const user = await currentUser();
    const role = await getFileAccess(file, userId, user?.emailAddresses?.[0]?.emailAddress || "");
    if (!canEditRole(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const label =
      typeof body?.label === "string" && body.label.trim()
        ? body.label.trim().slice(0, 120)
        : `Snapshot`;
    const authorName =
      user?.firstName ||
      user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
      "Member";

    const created = await DocumentVersion.create({
      fileId: id,
      label,
      title: file.title,
      content: file.content,
      authorId: userId,
      authorName,
    });

    return NextResponse.json(
      {
        version: {
          id: created._id.toString(),
          label: created.label,
          title: created.title,
          authorName: created.authorName,
          contentLength: typeof created.content === "string" ? created.content.length : 0,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST versions error:", error);
    return NextResponse.json({ error: "Failed to save version" }, { status: 500 });
  }
}
