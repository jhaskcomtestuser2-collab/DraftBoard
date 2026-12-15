import test from "node:test";
import assert from "node:assert/strict";
import { EditorState } from "@tiptap/pm/state";
import { Schema } from "@tiptap/pm/model";
import { collab, getVersion, sendableSteps } from "prosemirror-collab";
import { appendBatch, changesSince } from "../lib/documentHistory.js";
import { applyDocumentBatch } from "../lib/documentSync.js";

const schema = new Schema({ nodes: { doc: { content: "text*" }, text: {} } });
function client(clientID) {
  const ed = { schema, state: EditorState.create({ schema, plugins: [collab({ clientID })] }) };
  ed.view = {
    dispatch(tr) {
      ed.state = ed.state.apply(tr);
    },
  };
  return ed;
}
function pending(ed) {
  const { steps, version, clientID } = sendableSteps(ed.state);
  return { steps: steps.map((step) => step.toJSON()), version, clientID };
}
test("simultaneous typing at the same position merges and acknowledges both edits", () => {
  const a = client("a"),
    b = client("b");
  a.view.dispatch(a.state.tr.insertText("Hello"));
  b.view.dispatch(b.state.tr.insertText("World"));
  const first = pending(a);
  applyDocumentBatch(a, first);
  applyDocumentBatch(b, first);
  const second = pending(b);
  assert.equal(second.version, 1);
  applyDocumentBatch(a, second);
  applyDocumentBatch(b, second);
  assert.equal(a.state.doc.textContent, "HelloWorld");
  assert.ok(a.state.doc.eq(b.state.doc));
  assert.equal(getVersion(a.state), 2);
  assert.equal(sendableSteps(b.state), null);
});
test("a lost acknowledgement confirms the saved prefix and preserves newer typing", () => {
  const a = client("a");
  a.view.dispatch(a.state.tr.insertText("a"));
  const saved = pending(a);
  a.view.dispatch(a.state.tr.insertText("b"));
  applyDocumentBatch(a, saved);
  assert.equal(a.state.doc.textContent, "ab");
  assert.equal(pending(a).steps.length, 1);
  assert.throws(() => applyDocumentBatch(a, saved), /gap/);
});
test("missed changes are replayed in order and expired history requires a fresh snapshot", () => {
  const file = { title: "Example", docVersion: 0, docBatches: [] };
  for (let i = 0; i < 132; i++) {
    file.docBatches = appendBatch(file.docBatches, i, "b", [{ stepType: "replace" }]);
    file.docVersion++;
  }
  assert.equal(file.docBatches.length, 128);
  assert.deepEqual(
    changesSince(file, 130).batches.map((b) => b.version),
    [130, 131],
  );
  assert.equal(changesSince(file, 1).reset, true);
  assert.deepEqual(changesSince(file, 132).batches, []);
  assert.equal(changesSince({ ...file, docVersion: 133, docBatches: [] }, 132).reset, true);
  assert.equal(appendBatch([], 0, "a", [{ text: "x".repeat(1024 * 1024) }]).length, 0);
});
