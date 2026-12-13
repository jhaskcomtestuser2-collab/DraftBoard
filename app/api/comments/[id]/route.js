import { auth, currentUser } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { Comment } from "../../../../models/Comment";

function extractMentions(text) {
  const matches = String(text || "").match(/@([a-zA-Z0-9._-]+)/g) || [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))];
}

export async function PATCH(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid comment ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const comment = await Comment.findById(id);
    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (typeof body?.resolved === "boolean") {
      comment.resolved = body.resolved;
    }

    if (typeof body?.replyBody === "string" && body.replyBody.trim()) {
      const user = await currentUser();
      const authorName =
        user?.firstName ||
        user?.username ||
        user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
        "Member";
      const text = body.replyBody.trim().slice(0, 2000);
      comment.replies.push({
        authorId: userId,
        authorName,
        body: text,
        mentions: extractMentions(text),
      });
    }

    await comment.save();
    return NextResponse.json({
      comment: {
        id: comment._id.toString(),
        resolved: comment.resolved,
        replies: comment.replies.map((r) => ({
          id: r._id?.toString(),
          authorId: r.authorId,
          authorName: r.authorName,
          body: r.body,
          mentions: r.mentions || [],
          createdAt: r.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("PATCH /api/comments/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update comment" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid comment ID" }, { status: 400 });
  }

  try {
    await connectToDatabase();
    await Comment.findOneAndDelete({ _id: id, authorId: userId });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/comments/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete comment" },
      { status: 500 }
    );
  }
}
