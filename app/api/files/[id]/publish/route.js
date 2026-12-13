import { auth } from "@clerk/nextjs/server";
import crypto from "crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../../models/WorkspaceFile";

function hashPassword(password) {
  const salt = crypto.randomBytes(8).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

function makeSlug(title) {
  const base = String(title || "page")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28);
  return `${base || "page"}-${crypto.randomBytes(3).toString("hex")}`;
}

export async function GET(request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  await connectToDatabase();
  const file = await WorkspaceFile.findOne({ _id: id, userId }).lean();
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const origin = new URL(request.url).origin;
  return NextResponse.json({
    isPublished: Boolean(file.isPublished),
    publishSlug: file.publishSlug || "",
    publishUrl: file.publishSlug ? `${origin}/p/${file.publishSlug}` : "",
    hasPassword: Boolean(file.publishPasswordHash),
    publishExpiresAt: file.publishExpiresAt || null,
  });
}

export async function POST(request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    await connectToDatabase();
    const file = await WorkspaceFile.findOne({ _id: id, userId });
    if (!file) return NextResponse.json({ error: "Only owner can publish" }, { status: 403 });

    if (!file.publishSlug) {
      file.publishSlug = makeSlug(file.title);
    }
    file.isPublished = true;

    if (typeof body?.password === "string") {
      file.publishPasswordHash = body.password.trim()
        ? hashPassword(body.password.trim())
        : "";
    }
    if (body?.expiresAt) {
      const parsed = new Date(body.expiresAt);
      file.publishExpiresAt = Number.isNaN(parsed.getTime()) ? null : parsed;
    } else if (body?.expiresAt === "") {
      file.publishExpiresAt = null;
    }

    await file.save();
    const origin = new URL(request.url).origin;

    return NextResponse.json({
      isPublished: true,
      publishSlug: file.publishSlug,
      publishUrl: `${origin}/p/${file.publishSlug}`,
      hasPassword: Boolean(file.publishPasswordHash),
      publishExpiresAt: file.publishExpiresAt,
    });
  } catch (error) {
    console.error("POST publish error:", error);
    return NextResponse.json({ error: "Failed to publish" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  await connectToDatabase();
  const file = await WorkspaceFile.findOne({ _id: id, userId });
  if (!file) return NextResponse.json({ error: "Only owner can unpublish" }, { status: 403 });

  file.isPublished = false;
  await file.save();
  return NextResponse.json({ ok: true, isPublished: false });
}
