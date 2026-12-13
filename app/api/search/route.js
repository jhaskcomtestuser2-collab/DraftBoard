import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Form } from "../../../models/Form";
import { Project } from "../../../models/Project";
import { Task } from "../../../models/Task";
import { Workspace } from "../../../models/Workspace";
import { WorkspaceFile } from "../../../models/WorkspaceFile";

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({
      files: [],
      projects: [],
      tasks: [],
      forms: [],
      workspaces: [],
    });
  }

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const safeRegex = q
      ? { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }
      : null;

    const fileFilter = { userId, deletedAt: null };
    const projectFilter = { userId };
    const taskFilter = { userId };
    const formFilter = { userId };
    const wsFilter = { $or: [{ ownerId: userId }, { "members.userId": userId }] };

    if (safeRegex) {
      fileFilter.title = safeRegex;
      projectFilter.name = safeRegex;
      taskFilter.title = safeRegex;
      formFilter.title = safeRegex;
      wsFilter.name = safeRegex;
    }

    const [files, projects, tasks, forms, workspaces] = await Promise.all([
      WorkspaceFile.find(fileFilter).sort({ updatedAt: -1 }).limit(8).select("_id title type").lean(),
      Project.find(projectFilter).sort({ updatedAt: -1 }).limit(5).select("_id name color").lean(),
      Task.find(taskFilter).sort({ updatedAt: -1 }).limit(6).select("_id title status").lean(),
      Form.find(formFilter).sort({ updatedAt: -1 }).limit(5).select("_id title slug").lean(),
      Workspace.find(wsFilter).sort({ createdAt: 1 }).limit(5).select("_id name kind").lean(),
    ]);

    return NextResponse.json({
      files: files.map((f) => ({ id: f._id.toString(), title: f.title, type: f.type })),
      projects: projects.map((p) => ({ id: p._id.toString(), name: p.name, color: p.color })),
      tasks: tasks.map((t) => ({ id: t._id.toString(), title: t.title, status: t.status })),
      forms: forms.map((f) => ({ id: f._id.toString(), title: f.title, slug: f.slug })),
      workspaces: workspaces.map((w) => ({ id: w._id.toString(), name: w.name, kind: w.kind })),
    });
  } catch (error) {
    console.error("GET /api/search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
