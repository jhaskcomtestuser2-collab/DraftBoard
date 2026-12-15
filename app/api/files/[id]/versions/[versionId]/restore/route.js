import { auth, currentUser } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { canEditRole, getFileAccess } from "../../../../../../../lib/fileAccess";
import { connectToDatabase } from "../../../../../../../lib/mongodb";
import { DocumentVersion } from "../../../../../../../models/DocumentVersion";
import { WorkspaceFile } from "../../../../../../../models/WorkspaceFile";

export async function POST(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, versionId } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(versionId)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const file = await WorkspaceFile.findById(id).lean();
    const user = await currentUser();
    const role = await getFileAccess(file, userId, user?.emailAddresses?.[0]?.emailAddress || "");
    if (!canEditRole(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const version = await DocumentVersion.findOne({ _id: versionId, fileId: id }).lean();
    if (!version) {
      return NextResponse.json({ error: "Snapshot not found" }, { status: 404 });
    }

    const restored = await WorkspaceFile.findByIdAndUpdate(
      id,
      { $set: { title: version.title, content: version.content }, $inc: {docVersion:1}, $unset:{docBatches:1} },
      { returnDocument: "after" }
    ).lean();

    return NextResponse.json({
      file: {
        id: restored._id.toString(),
        title: restored.title,
        docVersion: restored.docVersion,
        content: restored.content,
      },
    });
  } catch (error) {
    console.error("Restore version error:", error);
    return NextResponse.json({ error: "Failed to restore version" }, { status: 500 });
  }
}
