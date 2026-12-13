import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Workspace } from "../../../models/Workspace";

function serializeWorkspace(w, currentUserId) {
  const me = (w.members || []).find((m) => m.userId === currentUserId);
  return {
    id: w._id.toString(),
    name: w.name,
    kind: w.kind,
    ownerId: w.ownerId,
    role: w.ownerId === currentUserId ? "owner" : me?.role || "viewer",
    members: w.members || [],
    teams: (w.teams || []).map((t) => ({
      id: t._id?.toString(),
      name: t.name,
      memberEmails: t.memberEmails || [],
      createdAt: t.createdAt,
    })),
    invitations: (w.invitations || [])
      .filter((inv) => !inv.acceptedAt)
      .map((inv) => ({
        id: inv._id?.toString(),
        token: inv.token,
        email: inv.email,
        role: inv.role,
        createdAt: inv.createdAt,
      })),
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  };
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    let workspaces = await Workspace.find({
      $or: [{ ownerId: userId }, { "members.userId": userId }],
    })
      .sort({ kind: -1, createdAt: 1 })
      .lean();

    // Auto-create Personal workspace on first visit
    if (workspaces.length === 0) {
      let email = "";
      try {
        const user = await currentUser();
        email = user?.emailAddresses?.[0]?.emailAddress || "";
      } catch {
        // Proceed with empty email if Clerk API is temporarily unavailable
      }
      const created = await Workspace.create({
        name: "Personal Workspace",
        kind: "personal",
        ownerId: userId,
        members: [{ userId, email, role: "owner" }],
      });
      workspaces = [created.toObject()];
    }

    return NextResponse.json({
      workspaces: workspaces.map((w) => serializeWorkspace(w, userId)),
    });
  } catch (error) {
    console.error("GET /api/workspaces error:", error);
    return NextResponse.json(
      { error: "Failed to load workspaces" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";
    if (!name) {
      return NextResponse.json({ error: "Workspace name is required" }, { status: 400 });
    }

    const user = await currentUser();
    const email = user?.emailAddresses?.[0]?.emailAddress || "";

    await connectToDatabase();
    const created = await Workspace.create({
      name,
      kind: "organization",
      ownerId: userId,
      members: [{ userId, email, role: "owner" }],
    });

    return NextResponse.json(
      { workspace: serializeWorkspace(created.toObject(), userId) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/workspaces error:", error);
    return NextResponse.json(
      { error: "Failed to create workspace" },
      { status: 500 }
    );
  }
}
