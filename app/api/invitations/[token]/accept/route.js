import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { Workspace } from "../../../../../models/Workspace";

export async function POST(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { token } = await context.params;
  if (!token) {
    return NextResponse.json({ error: "Missing invite token" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const workspace = await Workspace.findOne({ "invitations.token": token });
    if (!workspace) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    }

    const invite = workspace.invitations.find((inv) => inv.token === token);
    if (!invite) {
      return NextResponse.json({ error: "Invitation invalid" }, { status: 404 });
    }

    const user = await currentUser();
    const email = user?.emailAddresses?.[0]?.emailAddress || "";

    const alreadyMember = workspace.members.some((m) => m.userId === userId);
    if (!alreadyMember) {
      workspace.members.push({
        userId,
        email,
        role: invite.role || "editor",
      });
    }

    invite.acceptedAt = new Date();
    await workspace.save();

    return NextResponse.json({
      workspaceId: workspace._id.toString(),
      workspaceName: workspace.name,
      role: invite.role,
    });
  } catch (error) {
    console.error("POST /api/invitations/[token]/accept error:", error);
    return NextResponse.json(
      { error: "Failed to accept invitation" },
      { status: 500 }
    );
  }
}
