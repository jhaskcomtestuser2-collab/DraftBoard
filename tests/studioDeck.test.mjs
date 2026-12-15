import test from "node:test";
import assert from "node:assert/strict";
import { initialPages, DECK_FORMAT, expandLegacyDeck } from "../lib/studioDeck.js";
import { getTemplatesForFormat, buildPageFromTemplate } from "../lib/studioTemplateLibrary.js";

test("every presentation starts with a matching cover and seven editable layouts", () => {
  for (const t of getTemplatesForFormat(DECK_FORMAT)) {
    const slides = initialPages(DECK_FORMAT, t.id);
    assert.equal(slides.length, 8);
    assert.equal(new Set(slides.map((s) => s.name)).size, 8);
    assert.equal(new Set(slides.map((s) => s.id)).size, 8);
    assert.equal(slides[0].background, t.palette.bg);
    const layers = slides.flatMap((s) => s.elements);
    assert.equal(new Set(layers.map((el) => el.id)).size, layers.length);
    assert.ok(slides.every((s) => s.elements.some((el) => el.type === "text")));
  }
  assert.equal(initialPages(DECK_FORMAT).length, 8);
  assert.equal(initialPages(DECK_FORMAT, undefined, true)[0].elements.length, 0);
  assert.equal(initialPages("ig-post", "ig-post-tpl-01").length, 1);
});

test("the legacy Team All-Hands cover is preserved and expanded only once", () => {
  const cover = buildPageFromTemplate(DECK_FORMAT, "slide-16-9-tpl-06");
  cover.speakerNotes = "Keep me";
  const old = { formatId: DECK_FORMAT, pages: [cover] };
  const { pages } = expandLegacyDeck(old);
  assert.equal(pages.length, 8);
  assert.deepEqual(pages[0].elements, cover.elements);
  assert.equal(pages[0].speakerNotes, "Keep me");
  assert.equal(expandLegacyDeck({ ...old, pages }), null);
  assert.equal(expandLegacyDeck({ ...old, pages: [pages[0]] }), null);
  assert.equal(expandLegacyDeck({ ...old, pages: [{ id: "freeform" }] }), null);
});
