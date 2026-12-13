export const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
const round = (n) => Math.round(n * 100) / 100;
function rotate(x, y, angle) {
  const a = (angle * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

export function bounds(items) {
  const boxes = items.map((el) => {
    const a = ((el.rotation || 0) * Math.PI) / 180;
    const c = Math.abs(Math.cos(a)),
      s = Math.abs(Math.sin(a));
    const width = el.width * c + el.height * s,
      height = el.width * s + el.height * c;
    return { x: el.x + (el.width - width) / 2, y: el.y + (el.height - height) / 2, width, height };
  });
  const x = Math.min(...boxes.map((b) => b.x)),
    y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
  };
}

function snap(start, size, targets, limit) {
  let guide = null,
    offset = 0;
  for (const edge of [start, start + size / 2, start + size]) {
    for (const target of targets) {
      if (Math.abs(target - edge) < limit) {
        guide = target;
        offset = target - edge;
        limit = Math.abs(offset);
      }
    }
  }
  return { guide, offset };
}

export function moveItems(items, others, width, height, dx, dy, threshold) {
  const b = bounds(items);
  const targets = [
    { x: 0, y: 0, width, height },
    ...others.filter((el) => el.visible !== false).map((el) => bounds([el])),
  ];
  const x = snap(
    b.x + dx,
    b.width,
    targets.flatMap((t) => [t.x, t.x + t.width / 2, t.x + t.width]),
    threshold,
  );
  const y = snap(
    b.y + dy,
    b.height,
    targets.flatMap((t) => [t.y, t.y + t.height / 2, t.y + t.height]),
    threshold,
  );
  return {
    items: items.map((el) => ({ ...el, x: round(el.x + dx + x.offset), y: round(el.y + dy + y.offset) })),
    guides: { x: x.guide, y: y.guide },
  };
}

// Resize in the layer's local axes and keep the opposite edge or corner fixed.
export function resizeItem(el, handle, dx, dy, proportional) {
  const angle = el.rotation || 0;
  const [u, v] = rotate(dx, dy, -angle);
  const sx = handle.includes("w") ? -1 : handle.includes("e") ? 1 : 0;
  const sy = handle.includes("n") ? -1 : handle.includes("s") ? 1 : 0;
  let width = Math.max(1, el.width + sx * u),
    height = Math.max(1, el.height + sy * v);
  if (sx && sy && proportional) {
    const scale = Math.max(
      1 / el.width,
      1 / el.height,
      (width * el.width + height * el.height) / (el.width ** 2 + el.height ** 2),
    );
    width = el.width * scale;
    height = el.height * scale;
  }
  const [ox, oy] = rotate((sx * (width - el.width)) / 2, (sy * (height - el.height)) / 2, angle);
  const patch = {
    width: round(width),
    height: round(height),
    x: round(el.x + ox + (el.width - width) / 2),
    y: round(el.y + oy + (el.height - height) / 2),
  };
  if (el.type === "text" && sx && sy)
    patch.fontSize = Math.max(1, round(((el.fontSize || 32) * width) / el.width));
  return { ...el, ...patch };
}

export function alignItems(items, axis, factor, width, height) {
  const size = axis === "x" ? "width" : "height";
  const target = items.length === 1 ? { x: 0, y: 0, width, height } : bounds(items);
  return items.map((el) => {
    const b = bounds([el]);
    return { ...el, [axis]: round(el[axis] + target[axis] - b[axis] + (target[size] - b[size]) * factor) };
  });
}

function scaleItem(el, factor, offsetX, offsetY) {
  const next = { ...el, x: round(offsetX + el.x * factor), y: round(offsetY + el.y * factor) };
  for (const key of ["width", "height", "fontSize", "borderRadius", "strokeWidth", "letterSpacing", "blur"]) {
    if (typeof el[key] === "number") next[key] = round(el[key] * factor);
  }
  next.width = Math.max(0.01, next.width);
  next.height = Math.max(0.01, next.height);
  return next;
}

export function fitPages(design, format) {
  const factor = Math.min(format.width / design.width, format.height / design.height);
  const offsetX = (format.width - design.width * factor) / 2;
  const offsetY = (format.height - design.height * factor) / 2;
  return design.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => scaleItem(el, factor, offsetX, offsetY)),
  }));
}

export function scaleSelection(items, handle, dx, dy) {
  const box = bounds(items);
  const resized = resizeItem(box, handle, dx, dy, true);
  const factor = resized.width / box.width;
  return items.map((el) => scaleItem(el, factor, resized.x - box.x * factor, resized.y - box.y * factor));
}

export function expandGroups(items, ids) {
  const groups = new Set(
    items.filter((item) => item.groupId && ids.includes(item.id)).map((item) => item.groupId),
  );
  return items.filter((item) => ids.includes(item.id) || groups.has(item.groupId)).map((item) => item.id);
}
