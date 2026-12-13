"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CURSOR_COLORS = [
  "#2f55ff",
  "#e11d48",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#4f46e5",
];

function createClientId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `tab-${Math.random().toString(36).slice(2, 12)}`;
}

function pickCursorColor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return CURSOR_COLORS[hash % CURSOR_COLORS.length];
}

export function useRealtimeRoom(roomId, userName = "Member", onRemoteEvent) {
  const [cursors, setCursors] = useState({});
  const [connected, setConnected] = useState(false);
  const clientIdRef = useRef("");
  const onEventRef = useRef(onRemoteEvent);
  const channelRef = useRef(null);

  // Coalescing refs for network SSE cursor POSTs (never starve browser connection pool)
  const pendingCursorRef = useRef(null);
  const cursorInFlightRef = useRef(false);
  const lastBroadcastAtRef = useRef(0);
  const trailingTimerRef = useRef(null);
  const lastSeqBySenderRef = useRef(new Map());
  const localSeqRef = useRef(0);

  useEffect(() => {
    onEventRef.current = onRemoteEvent;
  }, [onRemoteEvent]);

  const handleIncoming = useCallback((msg, ownCid) => {
    if (!msg || typeof msg !== "object") return;
    if (msg.clientId && msg.clientId === ownCid) return;
    const senderId = msg.senderId || msg.clientId;
    if (!senderId || senderId === ownCid) return;

    if (msg.type === "cursor") {
      // Drop out-of-order stale cursor frames so the cursor never jumps backward
      if (typeof msg.seq === "number") {
        const prevSeq = lastSeqBySenderRef.current.get(senderId) ?? -1;
        if (msg.seq <= prevSeq) return;
        lastSeqBySenderRef.current.set(senderId, msg.seq);
      }
      setCursors((prev) => ({
        ...prev,
        [senderId]: {
          x: msg.x,
          y: msg.y,
          name: msg.name || "Member",
          color: msg.color || pickCursorColor(senderId),
          ts: Date.now(),
        },
      }));
    } else if (msg.type === "cursor_leave") {
      lastSeqBySenderRef.current.delete(senderId);
      setCursors((prev) => {
        if (!(senderId in prev)) return prev;
        const next = { ...prev };
        delete next[senderId];
        return next;
      });
    } else if (msg.type && msg.type !== "connected") {
      onEventRef.current?.(msg);
    }
  }, []);

  useEffect(() => {
    if (!roomId) return;
    if (!clientIdRef.current) clientIdRef.current = createClientId();
    const cid = clientIdRef.current;
    const seqMap = lastSeqBySenderRef.current;

    // 1. Instant 0ms local tab-to-tab channel (same browser)
    let bc = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(`draftboard-room-${roomId}`);
      channelRef.current = bc;
      bc.onmessage = (ev) => handleIncoming(ev.data, cid);
    }

    // 2. Cross-device SSE stream (different browsers / laptops)
    const source = new EventSource(
      `/api/realtime/${roomId}?clientId=${encodeURIComponent(cid)}`
    );

    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);

    source.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        handleIncoming(msg, cid);
      } catch {
        // Ignore malformed payloads
      }
    };

    const prune = setInterval(() => {
      const now = Date.now();
      setCursors((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [uid, c] of Object.entries(next)) {
          if (now - c.ts > 12_000) {
            delete next[uid];
            seqMap.delete(uid);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 3000);

    const handleUnload = () => {
      try {
        bc?.postMessage({ type: "cursor_leave", clientId: cid, senderId: cid });
      } catch {
        // Ignore
      }
      if (navigator.sendBeacon) {
        const blob = new Blob(
          [JSON.stringify({ type: "cursor_leave", clientId: cid })],
          { type: "application/json" }
        );
        navigator.sendBeacon(`/api/realtime/${roomId}`, blob);
      }
    };
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      if (trailingTimerRef.current) {
        clearTimeout(trailingTimerRef.current);
        trailingTimerRef.current = null;
      }
      clearInterval(prune);
      try {
        bc?.postMessage({ type: "cursor_leave", clientId: cid, senderId: cid });
        bc?.close();
      } catch {
        // Ignore
      }
      channelRef.current = null;
      source.close();
    };
  }, [roomId, handleIncoming]);

  const sendEvent = useCallback(
    (payload) => {
      if (!roomId) return;
      if (!clientIdRef.current) clientIdRef.current = createClientId();
      const cid = clientIdRef.current;
      const packet = { ...payload, clientId: cid, senderId: cid };

      // Instant local broadcast to sibling tabs
      try {
        channelRef.current?.postMessage(packet);
      } catch {
        // Ignore closed channel
      }

      fetch(`/api/realtime/${roomId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(packet),
        keepalive: payload.type === "cursor_leave",
      }).catch(() => {});
    },
    [roomId]
  );

  // Flush the newest queued cursor packet over HTTP (max 1 in-flight per tab)
  const flushCursorNetwork = useCallback(async () => {
    if (cursorInFlightRef.current || !roomId) return;
    cursorInFlightRef.current = true;
    try {
      while (pendingCursorRef.current) {
        const packet = pendingCursorRef.current;
        pendingCursorRef.current = null;
        try {
          await fetch(`/api/realtime/${roomId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(packet),
            priority: "high",
          });
        } catch {
          // Ignore transient network errors
        }
      }
    } finally {
      cursorInFlightRef.current = false;
    }
  }, [roomId]);

  const sendCursor = useCallback(
    (x, y, color) => {
      if (!roomId) return;
      if (!clientIdRef.current) clientIdRef.current = createClientId();
      const cid = clientIdRef.current;
      const resolvedColor = color || pickCursorColor(cid);

      const emit = () => {
        localSeqRef.current += 1;
        const packet = {
          type: "cursor",
          x,
          y,
          name: userName,
          color: resolvedColor,
          clientId: cid,
          senderId: cid,
          seq: localSeqRef.current,
        };
        // 1. Instant 0ms update to sibling tabs via BroadcastChannel
        try {
          channelRef.current?.postMessage(packet);
        } catch {
          // Ignore
        }
        // 2. Coalesced latest-position-wins update over SSE POST
        pendingCursorRef.current = packet;
        flushCursorNetwork();
      };

      const now = Date.now();
      const elapsed = now - lastBroadcastAtRef.current;
      if (elapsed >= 16) {
        lastBroadcastAtRef.current = now;
        if (trailingTimerRef.current) {
          clearTimeout(trailingTimerRef.current);
          trailingTimerRef.current = null;
        }
        emit();
      } else {
        // Always schedule the trailing resting position so cursor never stops short
        if (trailingTimerRef.current) clearTimeout(trailingTimerRef.current);
        trailingTimerRef.current = setTimeout(() => {
          lastBroadcastAtRef.current = Date.now();
          trailingTimerRef.current = null;
          emit();
        }, 16 - elapsed);
      }
    },
    [roomId, userName, flushCursorNetwork]
  );

  const sendCursorLeave = useCallback(() => {
    if (!roomId) return;
    if (!clientIdRef.current) clientIdRef.current = createClientId();
    const cid = clientIdRef.current;
    pendingCursorRef.current = null;
    if (trailingTimerRef.current) {
      clearTimeout(trailingTimerRef.current);
      trailingTimerRef.current = null;
    }
    sendEvent({ type: "cursor_leave" });
  }, [roomId, sendEvent]);

  return { cursors, connected, sendCursor, sendCursorLeave, sendEvent };
}
