import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";

export async function GET(request, context) {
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

    const origin = new URL(request.url).origin;
    const path = file.type === "canvas" ? `/canvas/${id}` : `/document/${id}`;

    return NextResponse.json({
      fileId: id,
      title: file.title,
      type: file.type,
      isOwner: file.userId === userId,
      accessLevel: file.accessLevel || "edit",
      sharedWith: (file.sharedWith || []).map((s) => ({
        email: s.email || "",
        userId: s.userId || "",
        role: s.role || "viewer",
      })),
      shareUrl: `${origin}${path}`,
    });
  } catch (error) {
    console.error("GET /api/files/[id]/share error:", error);
    return NextResponse.json(
      { error: "Failed to load sharing settings" },
      { status: 500 },
    );
  }
}

export async function POST(request, context) {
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
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = ["editor", "commenter", "viewer"].includes(body?.role)
      ? body.role
      : "viewer";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const file = await WorkspaceFile.findOne({ _id: id, userId });
    if (!file) {
      return NextResponse.json(
        { error: "Only the owner can share this file" },
        { status: 403 },
      );
    }

    const existing = (file.sharedWith || []).find(
      (s) => String(s.email || "").toLowerCase() === email,
    );
    if (existing) {
      existing.role = role;
    } else {
      file.sharedWith.push({ email, userId: "", role });
    }
    await file.save();

    return NextResponse.json({
      sharedWith: file.sharedWith.map((s) => ({
        email: s.email || "",
        userId: s.userId || "",
        role: s.role || "viewer",
      })),
    });
  } catch (error) {
    console.error("POST /api/files/[id]/share error:", error);
    return NextResponse.json(
      { error: "Failed to share file" },
      { status: 500 },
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
    const file = await WorkspaceFile.findOne({ _id: id, userId });
    if (!file) {
      return NextResponse.json(
        { error: "Only the owner can update sharing settings" },
        { status: 403 },
      );
    }

    if (["edit", "comment", "view"].includes(body?.accessLevel)) {
      file.accessLevel = body.accessLevel;
    }

    if (body?.email && ["editor", "commenter", "viewer"].includes(body?.role)) {
      const targetEmail = String(body.email).trim().toLowerCase();
      const entry = (file.sharedWith || []).find(
        (s) => String(s.email || "").toLowerCase() === targetEmail,
      );
      if (entry) entry.role = body.role;
    }

    await file.save();
    return NextResponse.json({
      accessLevel: file.accessLevel,
      sharedWith: file.sharedWith.map((s) => ({
        email: s.email || "",
        userId: s.userId || "",
        role: s.role || "viewer",
      })),
    });
  } catch (error) {
    console.error("PATCH /api/files/[id]/share error:", error);
    return NextResponse.json(
      { error: "Failed to update sharing settings" },
      { status: 500 },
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
  const email = (searchParams.get("email") || "").trim().toLowerCase();

  try {
    await connectToDatabase();
    const file = await WorkspaceFile.findOne({ _id: id, userId });
    if (!file) {
      return NextResponse.json(
        { error: "Only the owner can remove collaborators" },
        { status: 403 },
      );
    }

    file.sharedWith = (file.sharedWith || []).filter(
      (s) => String(s.email || "").toLowerCase() !== email,
    );
    await file.save();

    return NextResponse.json({
      sharedWith: file.sharedWith.map((s) => ({
        email: s.email || "",
        userId: s.userId || "",
        role: s.role || "viewer",
      })),
    });
  } catch (error) {
    console.error("DELETE /api/files/[id]/share error:", error);
    return NextResponse.json(
      { error: "Failed to remove collaborator" },
      { status: 500 },
    );
  }
}
