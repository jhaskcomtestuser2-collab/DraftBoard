import test from "node:test";
import assert from "node:assert/strict";
import { documentText, generateOutline } from "../lib/presentationGeneration.js";
import { presentationPages, validOptions, deckThemes, slideCounts } from "../lib/presentationLayout.js";

const options = { theme: "Forest", count: 4, notes: true };
const file = {
  title: "Roadmap",
  content: "<h1>Research &amp; testing</h1><p>Build &#49; prototype.</p><img src='private.png'>",
};
function outline(count) {
  return {
    title: "The product roadmap",
    subtitle: "From research to a prototype",
    notes: "Opening",
    slides: Array.from({ length: count - 1 }, (_, i) => ({
      title: "Phase " + i,
      points: ["Test the prototype", "Review feedback", "Decide next steps"],
      notes: "Presenter notes",
    })),
  };
}
function reply(value) {
  return Response.json({
    status: "completed",
    output: [
      { type: "reasoning" },
      { type: "message", content: [{ type: "output_text", text: JSON.stringify(value) }] },
    ],
  });
}

test("source extraction strips images and markup, keeps paragraphs, numbers and entities", () => {
  assert.equal(documentText(file.content), "Research & testing\nBuild 1 prototype.");
  assert.equal(documentText("<style>p{}</style><p>abc<br>def</p>"), "abc\ndef");
});
test("only supported deck settings are accepted", () => {
  assert.ok(validOptions(options));
  for (const bad of [
    null,
    { ...options, count: 3 },
    { ...options, theme: "bad" },
    { ...options, notes: 1 },
  ])
    assert.equal(validOptions(bad), false);
});

test("Responses request uses the server secret, sends plain text and enforces the slide count", async (t) => {
  const old = process.env.OPENAI_API_KEY;
  t.after(() => {
    if (old === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = old;
  });
  delete process.env.OPENAI_API_KEY;
  const noCall = () => assert.fail("Must not call the API");
  await assert.rejects(generateOutline(file, options, noCall), { status: 503 });
  process.env.OPENAI_API_KEY = "test-only";
  await assert.rejects(generateOutline({ ...file, content: "<p></p>" }, options, noCall), { status: 400 });
  await assert.rejects(generateOutline({ ...file, content: "a".repeat(60001) }, options, noCall), {
    status: 413,
  });
  let request;
  const result = await generateOutline(file, options, async (url, init) => {
    request = { url, ...init };
    return reply(outline(4));
  });
  assert.equal(request.url, "https://api.openai.com/v1/responses");
  assert.equal(request.headers.Authorization, "Bearer test-only");
  const body = JSON.parse(request.body);
  assert.equal(body.store, false);
  assert.equal(body.text.format.strict, true);
  assert.equal(body.text.format.schema.properties.slides.maxItems, 3);
  assert.deepEqual(JSON.parse(body.input), { title: file.title, text: documentText(file.content) });
  assert.deepEqual(result, outline(4));
  for (const [response, status] of [
    [reply(outline(5)), 502],
    [Response.json({ status: "incomplete" }), 502],
    [
      Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "refusal" }] }] }),
      422,
    ],
    [new Response("", { status: 401 }), 503],
    [new Response("", { status: 429 }), 429],
  ])
    await assert.rejects(
      generateOutline(file, options, async () => response),
      { status },
    );
});

test("every count and theme creates editable in-bounds slides and honors notes", () => {
  for (const { name } of deckThemes)
    for (const count of slideCounts)
      for (const notes of [true, false]) {
        const pages = presentationPages(outline(count), { theme: name, count, notes });
        assert.equal(pages.length, count);
        assert.equal(new Set(pages.map((p) => p.id)).size, count);
        const layers = pages.flatMap((p) => p.elements);
        assert.equal(new Set(layers.map((l) => l.id)).size, layers.length);
        for (const page of pages) {
          assert.equal(Boolean(page.speakerNotes), notes);
          assert.ok(page.elements.some((el) => el.type === "text" && el.text === page.name && !el.locked));
          for (const el of page.elements)
            assert.ok(el.x >= 0 && el.y >= 0 && el.x + el.width <= 1280 && el.y + el.height <= 720);
        }
      }
});
