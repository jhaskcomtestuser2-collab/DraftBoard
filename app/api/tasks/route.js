import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Task } from "../../../models/Task";
import { WorkspaceFile } from "../../../models/WorkspaceFile";

function decodeEntities(str) {
  return String(str || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
}

function extractChecklistItems(html) {
  const items = [];
  const regex = /<li[^>]*data-type="taskItem"[^>]*>([\s\S]*?)<\/li>/gi;
  let match;
  while ((match = regex.exec(String(html || ""))) !== null) {
    const fullTag = match[0];
    const inner = match[1];
    const checked = /data-checked="true"/i.test(fullTag);
    const text = decodeEntities(inner.replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 240);
    if (text) {
      items.push({ text, checked });
    }
  }
  return items;
}

function serializeTask(t) {
  return {
    id: t._id.toString(),
    projectId: t.projectId?.toString() || null,
    title: t.title,
    status: t.status,
    priority: t.priority,
    assignee: t.assignee || "",
    dueDate: t.dueDate || "",
    sourceFileId: t.sourceFileId?.toString() || null,
    sourceTitle: t.sourceTitle || "",
    sourceType: t.sourceType || "manual",
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const shouldSync = searchParams.get("sync") !== "false";

    if (shouldSync) {
      const docs = await WorkspaceFile.find({
        userId,
        type: "document",
        deletedAt: null,
      })
        .select("_id title content workspaceId")
        .lean();

      const existingDocTasks = await Task.find({
        userId,
        sourceType: "document",
      })
        .select("sourceFileId title")
        .lean();

      const existingKeySet = new Set(
        existingDocTasks.map((t) => `${t.sourceFileId?.toString()}::${t.title.toLowerCase()}`)
      );

      const toCreate = [];
      for (const doc of docs) {
        if (typeof doc.content !== "string") continue;
        const checklist = extractChecklistItems(doc.content);
        for (const item of checklist) {
          const key = `${doc._id.toString()}::${item.text.toLowerCase()}`;
          if (!existingKeySet.has(key)) {
            existingKeySet.add(key);
            toCreate.push({
              userId,
              workspaceId: doc.workspaceId || null,
              title: item.text,
              status: item.checked ? "done" : "todo",
              priority: "medium",
              assignee: "",
              dueDate: "",
              sourceFileId: doc._id,
              sourceTitle: doc.title,
              sourceType: "document",
            });
          }
        }
      }

      if (toCreate.length > 0) {
        await Task.insertMany(toCreate);
      }
    }

    const tasks = await Task.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ tasks: tasks.map(serializeTask) });
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json({ error: "Failed to load tasks" }, { status: 500 });
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 240) : "";
    if (!title) {
      return NextResponse.json({ error: "Task title is required" }, { status: 400 });
    }

    const status = ["todo", "in_progress", "done"].includes(body?.status)
      ? body.status
      : "todo";
    const priority = ["low", "medium", "high"].includes(body?.priority)
      ? body.priority
      : "medium";
    const assignee = typeof body?.assignee === "string" ? body.assignee.trim().slice(0, 120) : "";
    const dueDate = typeof body?.dueDate === "string" ? body.dueDate.trim() : "";
    const projectId =
      body?.projectId && mongoose.Types.ObjectId.isValid(body.projectId)
        ? body.projectId
        : null;

    await connectToDatabase();
    const created = await Task.create({
      userId,
      projectId,
      title,
      status,
      priority,
      assignee,
      dueDate,
      sourceType: "manual",
    });

    return NextResponse.json({ task: serializeTask(created.toObject()) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
