import { auth, currentUser } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Comment } from "../../../models/Comment";

function extractMentions(text) {
  const matches = String(text || "").match(/@([a-zA-Z0-9._-]+)/g) || [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))];
}

function serializeComment(c) {
  return {
    id: c._id.toString(),
    resourceId: c.resourceId.toString(),
    resourceType: c.resourceType,
    anchor: c.anchor || "",
    authorId: c.authorId,
    authorName: c.authorName,
    body: c.body,
    mentions: c.mentions || [],
    resolved: Boolean(c.resolved),
    replies: (c.replies || []).map((r) => ({
      id: r._id?.toString(),
      authorId: r.authorId,
      authorName: r.authorName,
      body: r.body,
      mentions: r.mentions || [],
      createdAt: r.createdAt,
    })),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const resourceId = searchParams.get("resourceId");
  if (!resourceId || !mongoose.Types.ObjectId.isValid(resourceId)) {
    return NextResponse.json(
      { error: "Valid resourceId is required" },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const comments = await Comment.find({ resourceId })
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ comments: comments.map(serializeComment) });
  } catch (error) {
    console.error("GET /api/comments error:", error);
    return NextResponse.json(
      { error: "Failed to load comments" },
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
    const resourceId = body?.resourceId;
    const resourceType = body?.resourceType === "canvas" ? "canvas" : "document";
    const text = typeof body?.body === "string" ? body.body.trim().slice(0, 2000) : "";
    const anchor = typeof body?.anchor === "string" ? body.anchor.trim().slice(0, 240) : "";

    if (!resourceId || !mongoose.Types.ObjectId.isValid(resourceId) || !text) {
      return NextResponse.json(
        { error: "resourceId and comment text are required" },
        { status: 400 }
      );
    }

    const user = await currentUser();
    const authorName =
      user?.firstName ||
      user?.username ||
      user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
      "Member";

    await connectToDatabase();
    const created = await Comment.create({
      resourceId,
      resourceType,
      anchor,
      authorId: userId,
      authorName,
      body: text,
      mentions: extractMentions(text),
    });

    return NextResponse.json(
      { comment: serializeComment(created.toObject()) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/comments error:", error);
    return NextResponse.json(
      { error: "Failed to create comment" },
      { status: 500 }
    );
  }
}
