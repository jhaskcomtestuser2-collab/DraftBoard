import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Workspace } from "../../../../models/Workspace";

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid workspace ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const workspace = await Workspace.findById(id);
    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const me = workspace.members.find((m) => m.userId === userId);
    const isOwner = workspace.ownerId === userId;
    const isAdmin = isOwner || me?.role === "admin";

    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Rename workspace
    if (typeof body?.name === "string" && body.name.trim()) {
      workspace.name = body.name.trim().slice(0, 100);
    }

    // Update member role
    if (body?.updateMemberRole?.userId && body?.updateMemberRole?.role) {
      const { userId: targetId, role } = body.updateMemberRole;
      if (["admin", "editor", "viewer"].includes(role) && targetId !== workspace.ownerId) {
        const target = workspace.members.find((m) => m.userId === targetId);
        if (target) target.role = role;
      }
    }

    // Remove member
    if (body?.removeMemberUserId && body.removeMemberUserId !== workspace.ownerId) {
      workspace.members = workspace.members.filter(
        (m) => m.userId !== body.removeMemberUserId
      );
    }

    // Transfer ownership (owner only)
    if (body?.transferOwnershipTo) {
      if (!isOwner) {
        return NextResponse.json(
          { error: "Only the owner can transfer ownership" },
          { status: 403 }
        );
      }
      const nextOwner = workspace.members.find(
        (m) => m.userId === body.transferOwnershipTo
      );
      if (!nextOwner) {
        return NextResponse.json(
          { error: "Target member not found" },
          { status: 404 }
        );
      }
      const prevOwner = workspace.members.find((m) => m.userId === userId);
      if (prevOwner) prevOwner.role = "admin";
      nextOwner.role = "owner";
      workspace.ownerId = nextOwner.userId;
    }

    await workspace.save();
    return NextResponse.json({ ok: true, id: workspace._id.toString() });
  } catch (error) {
    console.error("PATCH /api/workspaces/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update workspace" },
      { status: 500 }
    );
  }
}
