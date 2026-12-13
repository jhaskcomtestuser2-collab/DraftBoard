import { auth } from "@clerk/nextjs/server";
import crypto from "crypto";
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
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = ["admin", "editor", "viewer"].includes(body?.role)
      ? body.role
      : "editor";

    await connectToDatabase();
    const workspace = await Workspace.findById(id);
    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const me = workspace.members.find((m) => m.userId === userId);
    if (workspace.ownerId !== userId && me?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const token = crypto.randomBytes(16).toString("hex");
    workspace.invitations.push({
      token,
      email,
      role,
      createdBy: userId,
    });
    await workspace.save();

    const origin = new URL(request.url).origin;
    return NextResponse.json(
      {
        invitation: {
          token,
          email,
          role,
          inviteUrl: `${origin}/invite/${token}`,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/workspaces/[id]/invitations error:", error);
    return NextResponse.json(
      { error: "Failed to create invitation" },
      { status: 500 }
    );
  }
}
