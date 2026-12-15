import test from "node:test";
import assert from "node:assert/strict";
import {
  acceptPacket,
  enqueueLatest,
  geometryChanges,
  mergeGeometry,
  createCursorStore,
} from "../lib/realtimeUpdates.js";

test("delayed cursor and local echoes cannot rewind a cursor or resurrect a departed peer", () => {
  const seq = new Map();
  const receive = (type, n, senderId = "a") => acceptPacket(seq, { type, senderId, seq: n });
  assert.equal(receive("cursor", 3), true);
  assert.equal(receive("cursor", 3), false);
  assert.equal(receive("cursor", 2), false);
  assert.equal(receive("cursor", 1, "b"), true);
  assert.equal(receive("cursor_leave", 5), true);
  assert.equal(receive("cursor", 4), false);
  assert.equal(receive("doc_update", 2), true);
  assert.equal(receive("canvas_update", 8), true);
  assert.equal(receive("canvas_transform", 7), false);
});
test("100 moves in a busy network queue retain only the final position for the same drag", () => {
  const pending = [];
  for (let n = 0; n < 100; n++) enqueueLatest(pending, { type: "canvas_transform", target: "a", seq: n });
  assert.deepEqual(pending, [{ type: "canvas_transform", target: "a", seq: 99 }]);
  enqueueLatest(pending, { type: "canvas_transform", target: "b" });
  enqueueLatest(pending, { type: "canvas_update" });
  assert.equal(pending.length, 3);
});
test("independent drags merge without sending images or overriding local motion", () => {
  const board = [
    { id: "a", x: 10, y: 15, src: "data:image/png;base64," + "a".repeat(10000) },
    { id: "b", x: 33, y: 44 },
  ];
  const drag = { type: "move", origins: { a: { x: 0, y: 0 } } };
  assert.deepEqual(geometryChanges(board, drag), [{ id: "a", x: 10, y: 15 }]);
  const next = mergeGeometry(
    board,
    [
      { id: "a", x: -2 },
      { id: "b", x: 5, y: 6, text: "ignored" },
    ],
    drag,
  );
  assert.equal(next[0], board[0]);
  assert.deepEqual(next[1], { id: "b", x: 5, y: 6 });
});
test("a burst of pointer traffic updates all peers together once per display frame", (t) => {
  let render,
    scheduled = 0,
    notifications = 0;
  globalThis.requestAnimationFrame = (fn) => {
    render = fn;
    return ++scheduled;
  };
  t.after(() => {
    delete globalThis.requestAnimationFrame;
  });
  const store = createCursorStore();
  store.subscribe(() => notifications++);
  for (let n = 1; n <= 120; n++) store.update("a", { x: n, ts: 100 });
  store.update("b", { x: 30, ts: 110 });
  assert.equal(scheduled, 1);
  render();
  assert.equal(notifications, 1);
  assert.equal(store.snapshot().a.x, 120);
  assert.equal(store.snapshot().b.x, 30);
  store.update("a", null);
  render();
  assert.equal(store.snapshot().a, undefined);
  store.prune(13000);
  render();
  assert.deepEqual(store.snapshot(), {});
});
