import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectToDatabase } from "../../../../lib/mongodb";
import { WorkspaceFile } from "../../../../models/WorkspaceFile";

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  const derived = crypto.scryptSync(String(password || ""), salt, 32).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(keyHex, "hex"), Buffer.from(derived, "hex"));
}

function isExpired(file) {
  if (!file.publishExpiresAt) return false;
  return new Date(file.publishExpiresAt).getTime() < Date.now();
}

export async function GET(_request, context) {
  const { slug } = await context.params;
  try {
    await connectToDatabase();
    const file = await WorkspaceFile.findOne({
      publishSlug: slug,
      isPublished: true,
      deletedAt: null,
    }).lean();

    if (!file) {
      return NextResponse.json({ error: "Published page not found" }, { status: 404 });
    }
    if (isExpired(file)) {
      return NextResponse.json({ error: "This public link has expired" }, { status: 410 });
    }
    if (file.publishPasswordHash) {
      return NextResponse.json({
        requiresPassword: true,
        title: file.title,
        type: file.type,
      });
    }

    return NextResponse.json({
      requiresPassword: false,
      page: {
        title: file.title,
        type: file.type,
        content: file.content,
        updatedAt: file.updatedAt,
      },
    });
  } catch (error) {
    console.error("GET /api/p/[slug] error:", error);
    return NextResponse.json({ error: "Failed to load page" }, { status: 500 });
  }
}

export async function POST(request, context) {
  const { slug } = await context.params;
  try {
    const body = await request.json();
    await connectToDatabase();
    const file = await WorkspaceFile.findOne({
      publishSlug: slug,
      isPublished: true,
      deletedAt: null,
    }).lean();

    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (isExpired(file)) return NextResponse.json({ error: "Link expired" }, { status: 410 });

    if (file.publishPasswordHash && !verifyPassword(body?.password, file.publishPasswordHash)) {
      return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
    }

    return NextResponse.json({
      page: {
        title: file.title,
        type: file.type,
        content: file.content,
        updatedAt: file.updatedAt,
      },
    });
  } catch (error) {
    console.error("POST /api/p/[slug] error:", error);
    return NextResponse.json({ error: "Failed to verify" }, { status: 500 });
  }
}
