import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Project } from "../../../../models/Project";
import { Task } from "../../../../models/Task";

function serializeProject(p) {
  return {
    id: p._id.toString(),
    name: p.name,
    description: p.description || "",
    color: p.color || "#2f55ff",
    status: p.status || "active",
    leadEmail: p.leadEmail || "",
    members: Array.isArray(p.members) ? p.members : [],
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid project ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const project = await Project.findOne({ _id: id, userId });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    if (typeof body?.name === "string" && body.name.trim()) {
      project.name = body.name.trim().slice(0, 120);
    }
    if (typeof body?.description === "string") {
      project.description = body.description.trim().slice(0, 400);
    }
    if (["active", "paused", "completed"].includes(body?.status)) {
      project.status = body.status;
    }
    if (typeof body?.color === "string") {
      project.color = body.color.slice(0, 20);
    }
    if (typeof body?.addMember === "string" && body.addMember.trim()) {
      const member = body.addMember.trim().slice(0, 160);
      if (!project.members.includes(member)) {
        project.members.push(member);
      }
    }
    if (typeof body?.removeMember === "string" && body.removeMember.trim()) {
      const target = body.removeMember.trim();
      project.members = project.members.filter((m) => m !== target);
      if (project.leadEmail === target) {
        project.leadEmail = project.members[0] || "";
      }
    }
    if (typeof body?.leadEmail === "string") {
      const nextLead = body.leadEmail.trim().slice(0, 160);
      project.leadEmail = nextLead;
      if (nextLead && !project.members.includes(nextLead)) {
        project.members.push(nextLead);
      }
    }

    await project.save();
    return NextResponse.json({ project: serializeProject(project.toObject()) });
  } catch (error) {
    console.error("PATCH /api/projects/[id] error:", error);
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid project ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const deleted = await Project.findOneAndDelete({ _id: id, userId }).lean();
    if (!deleted) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    // Unlink tasks instead of losing them
    await Task.updateMany({ userId, projectId: id }, { $set: { projectId: null } });
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
  }
}
