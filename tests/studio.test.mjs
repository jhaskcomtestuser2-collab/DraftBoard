import test from "node:test";
import assert from "node:assert/strict";
import {
  alignItems,
  bounds,
  expandGroups,
  fitPages,
  moveItems,
  resizeItem,
  scaleSelection,
} from "../lib/studioGeometry.js";
import { createStarterPage, STUDIO_FORMATS, validDimensions } from "../lib/studioPresets.js";
import { buildPageFromTemplate, getTemplatesForFormat, templatePage } from "../lib/studioTemplateLibrary.js";

const a = { id: "a", x: 20, y: 10, width: 100, height: 50 };
const b = { id: "b", x: 150, y: 60, width: 70, height: 70 };

test("gallery previews and new pages agree across all 450 templates", () => {
  const ids = new Set();
  for (const format of STUDIO_FORMATS) {
    for (const tpl of getTemplatesForFormat(format.id)) {
      ids.add(tpl.id);
      const page = buildPageFromTemplate(format.id, tpl.id);
      assert.deepEqual(page, templatePage(tpl, format));
      assert.equal(new Set(page.elements.map((el) => el.id)).size, page.elements.length);
      for (const el of page.elements) {
        assert.ok(el.width > 0 && el.height > 0);
        if (el.type === "text") {
          assert.ok(
            el.x >= 0 &&
              el.y >= 0 &&
              el.x + el.width <= format.width + 1 &&
              el.y + el.height <= format.height + 1,
            tpl.id,
          );
        }
      }
    }
  }
  assert.equal(ids.size, 450);
});

test("blank pages are independent and custom dimensions are bounded", () => {
  const first = createStarterPage(),
    second = createStarterPage();
  assert.notEqual(first.id, second.id);
  assert.deepEqual(first.elements, []);
  assert.equal(validDimensions(64, 4096), true);
  for (const size of [0, 63, 4097, NaN, 120.2, "320"]) assert.equal(validDimensions(500, size), false);
});

test("rotated edge resize fixes the opposite edge", () => {
  const item = { ...a, rotation: 90 };
  const result = resizeItem(item, "e", 0, 20, false);
  assert.equal(result.width, 120);
  assert.equal(result.height, 50);
  assert.equal(result.y + result.height / 2 - result.width / 2, item.y + item.height / 2 - item.width / 2);
});

test("snapping matches the nearest visible edge and can be bypassed", () => {
  const result = moveItems([a], [b, { ...b, x: 149, visible: false }], 500, 500, 29, 0, 4);
  assert.equal(result.items[0].x, 50);
  assert.equal(result.guides.x, 150);
  assert.equal(moveItems([a], [b], 500, 500, 29, 0, 0).items[0].x, 49);
});

test("alignment uses rotated bounds and selection centers", () => {
  const [rotated] = alignItems([{ ...a, rotation: 90 }], "x", 0, 500, 500);
  assert.ok(Math.abs(bounds([rotated]).x) < 0.01);
  const [first, second] = alignItems([a, b], "y", 0.5);
  assert.equal(first.y + first.height / 2, second.y + second.height / 2);
});

test("scaling a group preserves spacing and scales typography", () => {
  const items = [
    { ...a, groupId: "g", fontSize: 40 },
    { ...b, groupId: "g" },
  ];
  assert.deepEqual(expandGroups([...items, { id: "c" }], ["b"]), ["a", "b"]);
  const [first, second] = scaleSelection(items, "se", 200, 120);
  assert.equal(first.fontSize, 80);
  assert.equal(first.x, a.x);
  assert.equal(second.x - first.x, 2 * (b.x - a.x));
  assert.equal(second.width, 2 * b.width);
});

test("format changes fit all pages without deforming their contents", () => {
  const design = { width: 400, height: 200, pages: [{ elements: [a] }, { elements: [b] }] };
  const pages = fitPages(design, { width: 200, height: 400 });
  assert.deepEqual(pages[0].elements[0], { ...a, x: 10, y: 155, width: 50, height: 25 });
  assert.equal(pages[1].elements[0].height, 35);
  assert.equal(a.height, 50);
});
