// Each channel has a separate sequence so late cursor messages cannot suppress edits.
export function lane(type) {
  if (type === "cursor" || type === "cursor_leave") return "cursor";
  if (type === "laser_point") return "laser";
  if (type === "canvas_transform" || type === "canvas_update") return "canvas";
  return type;
}

export function acceptPacket(sequences, packet) {
  if (!Number.isSafeInteger(packet.seq)) return true;
  const key = packet.senderId + ":" + lane(packet.type);
  if ((sequences.get(key) ?? -1) >= packet.seq) return false;
  sequences.set(key, packet.seq);
  return true;
}

// A slow request should never build an unbounded backlog of old positions.
// Only replace adjacent, self-contained updates for the same target.
export function enqueueLatest(queue, packet) {
  const previous = queue.at(-1);
  if (
    previous &&
    previous.type === packet.type &&
    (["doc_update", "doc_title", "canvas_title", "laser_point"].includes(packet.type) ||
      (packet.type === "canvas_transform" && previous.target === packet.target))
  ) {
    queue[queue.length - 1] = packet;
  } else queue.push(packet);
}

export function createCursorStore() {
  const listeners = new Set();
  let current = {};
  let frame = null;
  const positions = new Map();
  function publish() {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      current = Object.fromEntries(positions);
      listeners.forEach((fn) => fn());
    });
  }
  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    snapshot: () => current,
    update(id, point) {
      if (point) positions.set(id, point);
      else positions.delete(id);
      publish();
    },
    prune(now) {
      for (const [id, point] of positions) {
        if (now - point.ts > 12000) {
          positions.delete(id);
          publish();
        }
      }
    },
    clear() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      positions.clear();
      current = {};
    },
  };
}

export function geometryChanges(objects, drag) {
  const changes = [];
  for (const obj of objects) {
    const { id, x, y, width, height, rotation } = obj;
    if (drag.type === "move" && Object.hasOwn(drag.origins, id)) changes.push({ id, x, y });
    if (drag.type === "resize" && id === drag.id) changes.push({ id, width, height });
    if (drag.type === "rotate" && id === drag.id) changes.push({ id, rotation });
  }
  return changes;
}

export function mergeGeometry(objects, changes, drag) {
  const remote = new Map(changes.map((change) => [change.id, change]));
  return objects.map((obj) => {
    const change = remote.get(obj.id);
    if (!change || drag?.id === obj.id || (drag?.origins && Object.hasOwn(drag.origins, obj.id)))
      return obj;
    const next = { ...obj };
    for (const key of ["x", "y", "width", "height", "rotation"]) {
      if (Number.isFinite(change[key])) next[key] = change[key];
    }
    return next;
  });
}
