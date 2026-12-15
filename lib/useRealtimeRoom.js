"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { acceptPacket, createCursorStore, enqueueLatest } from "./realtimeUpdates";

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
  const [cursorStore] = useState(createCursorStore);
  const [connected, setConnected] = useState(false);
  const onEventRef = useRef(onRemoteEvent);
  const roomRef = useRef(null);
  useEffect(() => {
    onEventRef.current = onRemoteEvent;
  }, [onRemoteEvent]);

  useEffect(() => {
    if (!roomId) return;
    const cid = createClientId();
    const url = "/api/realtime/" + encodeURIComponent(roomId);
    const sequences = new Map();
    let seq = 0,
      closed = false;
    let frame = null,
      latestPoint = null,
      visible = false;
    let pendingCursor = null,
      inFlight = 0,
      timer = null,
      lastPost = -Infinity;
    const edits = [];
    let sending = false;
    const channel =
      typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("draftboard-room-" + roomId) : null;
    function receive(msg, local) {
      const sender = msg?.senderId || msg?.clientId;
      if (closed || !sender || sender === cid || msg.type === "connected") return;
      if (!acceptPacket(sequences, msg)) return;
      if (msg.type === "cursor") {
        if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return;
        cursorStore.update(sender, {
          ...msg,
          local,
          ts: Date.now(),
          name: msg.name || "Member",
          color: msg.color || pickCursorColor(sender),
        });
      } else if (msg.type === "cursor_leave") cursorStore.update(sender, null);
      else onEventRef.current?.(msg);
    }
    if (channel) channel.onmessage = (e) => receive(e.data, true);
    const source = new EventSource(url + "?clientId=" + encodeURIComponent(cid));
    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);
    source.onmessage = (e) => {
      try {
        receive(JSON.parse(e.data), false);
      } catch {
        /* Ignore malformed events. */
      }
    };
    function publish(payload) {
      const packet = { ...payload, clientId: cid, senderId: cid, seq: ++seq };
      channel?.postMessage(packet);
      return packet;
    }
    async function post(packet) {
      try {
        await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(packet),
          signal: AbortSignal.timeout(packet.type === "cursor" ? 2500 : 10000),
          keepalive: packet.type === "cursor_leave",
        });
      } catch {
        /* A stalled connection must not block subsequent frames. */
      }
    }
    // Local tabs receive every frame. Pipeline two network positions to avoid
    // waiting an entire round trip on high-latency connections.
    function flushCursor() {
      if (closed || !pendingCursor || inFlight >= 2 || timer !== null) return;
      const wait = 33 - (performance.now() - lastPost);
      if (wait > 0) {
        timer = setTimeout(() => {
          timer = null;
          flushCursor();
        }, Math.ceil(wait));
        return;
      }
      lastPost = performance.now();
      const packet = pendingCursor;
      pendingCursor = null;
      inFlight++;
      post(packet).finally(() => {
        inFlight--;
        flushCursor();
      });
    }
    function leave() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      latestPoint = null;
      pendingCursor = null;
      clearTimeout(timer);
      timer = null;
      if (visible) {
        visible = false;
        post(publish({ type: "cursor_leave" }));
      }
    }
    function cursor(getPoint, name, color) {
      latestPoint = getPoint;
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const point = latestPoint();
        if (!point) {
          leave();
          return;
        }
        visible = true;
        pendingCursor = publish({ ...point, type: "cursor", name, color: color || pickCursorColor(cid) });
        flushCursor();
      });
    }
    async function send(payload) {
      const packet = publish(payload);
      enqueueLatest(edits, packet);
      if (sending) return;
      sending = true;
      try {
        while (edits.length) await post(edits.shift());
      } finally {
        sending = false;
      }
    }
    roomRef.current = { send, leave, cursor };
    const prune = setInterval(() => cursorStore.prune(Date.now()), 3000);
    window.addEventListener("pagehide", leave);
    window.addEventListener("blur", leave);
    return () => {
      leave();
      closed = true;
      roomRef.current = null;
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("blur", leave);
      clearInterval(prune);
      cursorStore.clear();
      channel?.close();
      source.close();
    };
  }, [roomId, cursorStore]);

  const sendCursor = useCallback(
    (x, y, color) => {
      roomRef.current?.cursor(typeof x === "function" ? x : () => ({ x, y }), userName, color);
    },
    [userName],
  );
  const sendCursorLeave = useCallback(() => roomRef.current?.leave(), []);
  const sendEvent = useCallback((payload) => roomRef.current?.send(payload), []);
  return { cursorStore, connected, sendCursor, sendCursorLeave, sendEvent };
}
