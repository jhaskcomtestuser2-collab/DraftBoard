import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Task } from "../../../../models/Task";

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const updates = {};

    if (typeof body?.title === "string" && body.title.trim()) {
      updates.title = body.title.trim().slice(0, 240);
    }
    if (["todo", "in_progress", "done"].includes(body?.status)) {
      updates.status = body.status;
    }
    if (["low", "medium", "high"].includes(body?.priority)) {
      updates.priority = body.priority;
    }
    if (typeof body?.assignee === "string") {
      updates.assignee = body.assignee.trim().slice(0, 120);
    }
    if (typeof body?.dueDate === "string") {
      updates.dueDate = body.dueDate.trim();
    }
    if (body?.projectId !== undefined) {
      updates.projectId =
        body.projectId && mongoose.Types.ObjectId.isValid(body.projectId)
          ? body.projectId
          : null;
    }

    await connectToDatabase();
    const updated = await Task.findOneAndUpdate(
      { _id: id, userId },
      { $set: updates },
      { returnDocument: "after" }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({
      task: {
        id: updated._id.toString(),
        projectId: updated.projectId?.toString() || null,
        title: updated.title,
        status: updated.status,
        priority: updated.priority,
        assignee: updated.assignee || "",
        dueDate: updated.dueDate || "",
        sourceFileId: updated.sourceFileId?.toString() || null,
        sourceTitle: updated.sourceTitle || "",
        sourceType: updated.sourceType || "manual",
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const deleted = await Task.findOneAndDelete({ _id: id, userId }).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}
