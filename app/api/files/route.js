import { auth, currentUser } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../lib/mongodb";
import { Workspace } from "../../../models/Workspace";
import { WorkspaceFile } from "../../../models/WorkspaceFile";

function buildFilePreview(file) {
  if (file.type === "canvas") {
    const content = file.content && typeof file.content === "object" ? file.content : {};
    const rawObjects = Array.isArray(content.objects)
      ? content.objects
      : Array.isArray(content.notes)
        ? content.notes
        : [];
    const rawEdges = Array.isArray(content.edges) ? content.edges : [];
    return {
      objects: rawObjects.slice(0, 30).map((o) => ({
        id: o.id,
        type: o.type || "rect",
        x: typeof o.x === "number" ? o.x : 0,
        y: typeof o.y === "number" ? o.y : 0,
        width: o.width || 120,
        height: o.height || 80,
        fill: o.fill || (o.tone === "blue" ? "#dbeafe" : o.tone === "emerald" ? "#d1fae5" : "#fef3c7"),
        stroke: o.stroke || "#94a3b8",
      })),
      edges: rawEdges.slice(0, 30).map((e) => ({
        id: e.id,
        from: e.from,
        to: e.to,
      })),
      count: rawObjects.length,
    };
  }

  const rawHtml = typeof file.content === "string" ? file.content : "";
  const text = rawHtml
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<\/(p|h[1-6]|li|div|blockquote|tr)>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
  return { text };
}

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const q = searchParams.get("q")?.trim();
    const workspaceId = searchParams.get("workspaceId");
    const folderId = searchParams.get("folderId");
    const trashed = searchParams.get("trashed") === "true";
    const shared = searchParams.get("shared") === "true";

    const filter = {
      deletedAt: trashed ? { $ne: null } : null,
    };

    if (shared) {
      const user = await currentUser();
      const email = (user?.emailAddresses?.[0]?.emailAddress || "").toLowerCase();
      // Workspaces where user is an invited member but NOT owner
      const sharedWorkspaces = await Workspace.find({
        "members.userId": userId,
        ownerId: { $ne: userId },
      })
        .select("_id")
        .lean();
      const wsIds = sharedWorkspaces.map((w) => w._id);
      const orClauses = [
        { workspaceId: { $in: wsIds } },
        { "sharedWith.userId": userId },
      ];
      if (email) {
        orClauses.push({ "sharedWith.email": email });
      }
      filter.$or = orClauses;
    } else if (workspaceId && mongoose.Types.ObjectId.isValid(workspaceId)) {
      const ws = await Workspace.findById(workspaceId).lean();
      const isMember =
        ws && (ws.ownerId === userId || (ws.members || []).some((m) => m.userId === userId));
      if (isMember) {
        if (ws.kind === "personal") {
          filter.$or = [{ workspaceId }, { workspaceId: null, userId }];
        } else {
          filter.workspaceId = workspaceId;
        }
      } else {
        filter.userId = userId;
      }
    } else {
      filter.userId = userId;
    }

    if (type === "document" || type === "canvas") {
      filter.type = type;
    }
    if (folderId && mongoose.Types.ObjectId.isValid(folderId)) {
      filter.folderId = folderId;
    }
    if (q) {
      filter.title = {
        $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const files = await WorkspaceFile.find(filter)
      .sort({ pinned: -1, updatedAt: -1 })
      .lean();

    return NextResponse.json({
      files: files.map((f) => ({
        id: f._id.toString(),
        title: f.title,
        type: f.type,
        workspaceId: f.workspaceId?.toString() || null,
        folderId: f.folderId?.toString() || null,
        pinned: Boolean(f.pinned),
        tags: Array.isArray(f.tags) ? f.tags : [],
        isPublished: Boolean(f.isPublished),
        publishSlug: f.publishSlug || null,
        deletedAt: f.deletedAt || null,
        preview: buildFilePreview(f),
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
      })),
    });
  } catch (error) {
    console.error("GET /api/files error:", error);
    return NextResponse.json(
      { error: "Failed to load files" },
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
    const type = body?.type === "canvas" ? "canvas" : "document";
    const defaultTitle = type === "canvas" ? "Untitled Canvas" : "Untitled Document";
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 160)
        : defaultTitle;

    const workspaceId =
      body?.workspaceId && mongoose.Types.ObjectId.isValid(body.workspaceId)
        ? body.workspaceId
        : null;
    const folderId =
      body?.folderId && mongoose.Types.ObjectId.isValid(body.folderId)
        ? body.folderId
        : null;

    await connectToDatabase();

    const defaultContent = type === "canvas" ? { objects: [], edges: [] } : "";
    const content = body?.content !== undefined ? body.content : defaultContent;

    const created = await WorkspaceFile.create({
      userId,
      workspaceId,
      folderId,
      title,
      type,
      content,
    });

    return NextResponse.json(
      {
        file: {
          id: created._id.toString(),
          title: created.title,
          type: created.type,
          workspaceId: created.workspaceId?.toString() || null,
          folderId: created.folderId?.toString() || null,
          deletedAt: null,
          createdAt: created.createdAt,
          updatedAt: created.updatedAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/files error:", error);
    return NextResponse.json(
      { error: "Failed to create file" },
      { status: 500 }
    );
  }
}
