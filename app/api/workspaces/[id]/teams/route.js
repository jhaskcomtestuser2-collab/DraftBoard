import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { Workspace } from "../../../../../models/Workspace";

export async function POST(request, context) {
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
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";
    if (!name) {
      return NextResponse.json({ error: "Team name is required" }, { status: 400 });
    }

    const memberEmails = Array.isArray(body?.memberEmails)
      ? body.memberEmails.map((e) => String(e).trim()).filter(Boolean)
      : [];

    await connectToDatabase();
    const workspace = await Workspace.findById(id);
    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const me = workspace.members.find((m) => m.userId === userId);
    if (workspace.ownerId !== userId && me?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    workspace.teams.push({ name, memberEmails });
    await workspace.save();
    const created = workspace.teams[workspace.teams.length - 1];

    return NextResponse.json(
      {
        team: {
          id: created._id.toString(),
          name: created.name,
          memberEmails: created.memberEmails,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/workspaces/[id]/teams error:", error);
    return NextResponse.json(
      { error: "Failed to create team" },
      { status: 500 }
    );
  }
}
