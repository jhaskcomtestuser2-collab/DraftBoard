import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

if (!global.__draftboardSseRooms) {
  global.__draftboardSseRooms = new Map();
}

const encoder = new TextEncoder();
function encodeEvent(event) {
  return encoder.encode("data: " + JSON.stringify(event) + "\n\n");
}

function getRoom(roomId) {
  if (!global.__draftboardSseRooms.has(roomId)) {
    global.__draftboardSseRooms.set(roomId, new Set());
  }
  return global.__draftboardSseRooms.get(roomId);
}

export async function GET(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await context.params;
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId") || userId;
  const room = getRoom(roomId);
  let subscriber;
  let ping;
  function disconnect() {
    clearInterval(ping);
    request.signal.removeEventListener("abort", disconnect);
    room.delete(subscriber);
    if (!room.size && global.__draftboardSseRooms.get(roomId) === room) {
      global.__draftboardSseRooms.delete(roomId);
    }
  }
  const stream = new ReadableStream({
    start(controller) {
      subscriber = {
        userId,
        clientId,
        send(bytes) {
          try {
            controller.enqueue(bytes);
          } catch {
            disconnect();
          }
        },
      };
      room.add(subscriber);
      ping = setInterval(() => subscriber.send(encoder.encode(": keepalive\n\n")), 25_000);
      request.signal.addEventListener("abort", disconnect, { once: true });
      subscriber.send(encodeEvent({ type: "connected", userId, clientId, peers: room.size }));
    },
    cancel: disconnect,
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(request, context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomId } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false }, { status: 400 });

  const senderClientId = body.clientId || "";
  const room = global.__draftboardSseRooms.get(roomId);
  if (!room?.size) return NextResponse.json({ ok: true, peers: 0 });
  const event = {
    ...body,
    senderId: senderClientId || userId,
    ts: Date.now(),
  };

  // Encode once per event, regardless of the number of collaborators.
  let bytes;
  for (const sub of room) {
    // Filter by per-tab clientId so even 2 tabs of the same account sync live!
    if (senderClientId ? sub.clientId !== senderClientId : sub.userId !== userId) {
      bytes ??= encodeEvent(event);
      sub.send(bytes);
    }
  }

  return NextResponse.json({ ok: true, peers: room.size });
}
