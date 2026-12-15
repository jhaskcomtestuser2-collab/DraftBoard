import { test } from "node:test";
import assert from "node:assert/strict";
import { filterForms, FORM_PRESETS, BLANK_FORM } from "../lib/formTemplates.js";

const forms = [
  { title: "Event RSVP", responseCount: 1, published: true, lastResponseAt: "2026-12-01" },
  { title: "Feedback", responseCount: 3, published: true, lastResponseAt: "2026-11-01" },
  { title: "Contact", responseCount: 0, published: false },
];
test("form filters and response sorting preserve the original collection", () => {
  assert.deepEqual(filterForms(forms, "rsvp EVENT", "live", "name"), [forms[0]]);
  assert.deepEqual(filterForms(forms, "", "draft", "name"), [forms[2]]);
  assert.deepEqual(filterForms(forms, "", "responses", "responses"), [forms[1], forms[0]]);
  assert.equal(filterForms(forms, "", "all", "activity")[0].title, "Event RSVP");
  assert.equal(forms[0].title, "Event RSVP");
});
test("dashboard and builder share populated form templates", () => {
  assert.equal(FORM_PRESETS.find((t) => t.id === "rsvp").fields.length, 4);
  assert.equal(BLANK_FORM.fields.length, 0);
  assert.equal(new Set(FORM_PRESETS.map((t) => t.id)).size, 5);
  for (const preset of FORM_PRESETS) {
    for (const field of preset.fields) {
      assert.ok(field.label);
      if (["select", "radio", "checkbox"].includes(field.type)) assert.ok(field.options?.length > 1);
    }
  }
});
