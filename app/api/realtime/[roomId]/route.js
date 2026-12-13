import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

if (!global.__draftboardSseRooms) {
  global.__draftboardSseRooms = new Map();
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
  const encoder = new TextEncoder();

  let subscriber;
  const stream = new ReadableStream({
    start(controller) {
      subscriber = {
        userId,
        clientId,
        send(payload) {
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
          } catch {
            room.delete(subscriber);
          }
        },
      };
      room.add(subscriber);
      // Flush headers immediately so proxies/browsers deliver SSE frames without buffering
      try {
        controller.enqueue(encoder.encode(": connected\n\n"));
      } catch {
        // Ignore
      }
      subscriber.send({ type: "connected", userId, clientId, peers: room.size });

      const ping = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          clearInterval(ping);
          room.delete(subscriber);
        }
      }, 25_000);

      request.signal.addEventListener("abort", () => {
        clearInterval(ping);
        room.delete(subscriber);
      });
    },
    cancel() {
      if (subscriber) room.delete(subscriber);
    },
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
  const room = getRoom(roomId);
  const event = {
    ...body,
    senderId: senderClientId || userId,
    ts: Date.now(),
  };

  for (const sub of room) {
    // Filter by per-tab clientId so even 2 tabs of the same account sync live!
    if (senderClientId ? sub.clientId !== senderClientId : sub.userId !== userId) {
      sub.send(event);
    }
  }

  return NextResponse.json({ ok: true, peers: room.size });
}
