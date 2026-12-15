import { auth, currentUser } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { canEditRole, getFileAccess } from "../../../../lib/fileAccess";
import { connectToDatabase } from "../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../models/WorkspaceFile";

export async function GET(_request, context) {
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
    const file = await WorkspaceFile.findById(id).lean();
    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    let emails = [];
    if (file.userId !== userId) {
      try {
        const user = await currentUser();
        emails = (user?.emailAddresses || [])
          .map((e) => e.emailAddress)
          .filter(Boolean);
      } catch {
        emails = [];
      }
    }
    const myRole = await getFileAccess(file, userId, emails);

    if (!myRole) {
      return NextResponse.json(
        { error: "You do not have access to this file" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      file: {
        id: file._id.toString(),
        title: file.title,
        type: file.type,
        content: file.content,
        docVersion: file.docVersion ?? 0,
        myRole,
        accessLevel: file.accessLevel || "edit",
        workspaceId: file.workspaceId?.toString() || null,
        folderId: file.folderId?.toString() || null,
        deletedAt: file.deletedAt || null,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
      },
    });
  } catch (error) {
    console.error("GET /api/files/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load file" },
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
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const file = await WorkspaceFile.findById(id).lean();
    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    let emails = [];
    if (file.userId !== userId) {
      try {
        const user = await currentUser();
        emails = (user?.emailAddresses || [])
          .map((e) => e.emailAddress)
          .filter(Boolean);
      } catch {
        emails = [];
      }
    }
    const myRole = await getFileAccess(file, userId, emails);

    if (!canEditRole(myRole)) {
      return NextResponse.json(
        { error: "You have read-only access to this file" },
        { status: 403 }
      );
    }

    const updates = {};

    if (typeof body?.title === "string") {
      const trimmed = body.title.trim().slice(0, 160);
      if (!trimmed) {
        return NextResponse.json(
          { error: "Title cannot be empty" },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (body?.content !== undefined) {
      updates.content = body.content;
    }

    if (body?.folderId !== undefined) {
      updates.folderId =
        body.folderId && mongoose.Types.ObjectId.isValid(body.folderId)
          ? body.folderId
          : null;
    }

    if (body?.restore === true) {
      updates.deletedAt = null;
    }

    if (typeof body?.pinned === "boolean") {
      updates.pinned = body.pinned;
    }

    if (Array.isArray(body?.tags)) {
      updates.tags = [
        ...new Set(
          body.tags
            .map((t) => String(t || "").trim().slice(0, 32))
            .filter(Boolean)
        ),
      ].slice(0, 12);
    }

    const updated = await WorkspaceFile.findByIdAndUpdate(
      id,
      body?.content !== undefined && file.type === "document"
        ? { $set: updates, $inc: { docVersion: 1 }, $unset: { docBatches: 1 } }
        : { $set: updates },
      { returnDocument: "after" }
    ).lean();

    return NextResponse.json({
      file: {
        id: updated._id.toString(),
        title: updated.title,
        type: updated.type,
        content: updated.content,
        myRole,
        workspaceId: updated.workspaceId?.toString() || null,
        folderId: updated.folderId?.toString() || null,
        pinned: Boolean(updated.pinned),
        tags: Array.isArray(updated.tags) ? updated.tags : [],
        deletedAt: updated.deletedAt || null,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error) {
    console.error("PATCH /api/files/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update file" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const permanent = searchParams.get("permanent") === "true";

  try {
    await connectToDatabase();

    if (permanent) {
      const deleted = await WorkspaceFile.findOneAndDelete({
        _id: id,
        userId,
      }).lean();
      if (!deleted) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
      return NextResponse.json({ ok: true, id, permanent: true });
    }

    // Soft-delete: move to Trash
    const trashed = await WorkspaceFile.findOneAndUpdate(
      { _id: id, userId },
      { $set: { deletedAt: new Date() } },
      { returnDocument: "after" }
    ).lean();

    if (!trashed) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id, trashed: true });
  } catch (error) {
    console.error("DELETE /api/files/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}
