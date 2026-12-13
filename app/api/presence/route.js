import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const COLORS = ["#2f55ff", "#f59e0b", "#10b981", "#e11d48", "#8b5cf6"];

if (!global.__draftboardPresence) {
  global.__draftboardPresence = new Map();
}

function getRoom(resourceId) {
  if (!global.__draftboardPresence.has(resourceId)) {
    global.__draftboardPresence.set(resourceId, new Map());
  }
  return global.__draftboardPresence.get(resourceId);
}

function pruneAndList(room) {
  const now = Date.now();
  const list = [];
  for (const [uid, entry] of room.entries()) {
    const ageMs = now - entry.lastSeen;
    if (ageMs > 60_000) {
      room.delete(uid);
      continue;
    }
    list.push({
      ...entry,
      status: ageMs < 15_000 ? "active" : ageMs < 40_000 ? "online" : "idle",
    });
  }
  return list;
}

export async function GET(request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const resourceId = searchParams.get("resourceId");
  if (!resourceId) {
    return NextResponse.json({ users: [] });
  }
  const room = getRoom(resourceId);
  return NextResponse.json({ users: pruneAndList(room) });
}

export async function POST(request) {
  // Use local JWT auth() only — never call currentUser() on heartbeats to avoid Clerk 429s
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const resourceId = body?.resourceId;
    if (!resourceId) {
      return NextResponse.json({ error: "resourceId required" }, { status: 400 });
    }

    const room = getRoom(resourceId);
    const existing = room.get(userId);
    const color = existing?.color || COLORS[room.size % COLORS.length];
    const name =
      (typeof body?.name === "string" && body.name.trim().slice(0, 40)) ||
      existing?.name ||
      "Member";

    room.set(userId, {
      userId,
      name,
      color,
      cursor: body?.cursor || existing?.cursor || null,
      viewport: body?.viewport || existing?.viewport || null,
      lastSeen: Date.now(),
    });

    return NextResponse.json({ users: pruneAndList(room) });
  } catch (error) {
    console.error("POST /api/presence error:", error);
    return NextResponse.json(
      { error: "Presence update failed" },
      { status: 500 }
    );
  }
}
