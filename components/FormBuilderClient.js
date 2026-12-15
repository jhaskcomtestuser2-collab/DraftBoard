"use client";

import { Suspense, useRef, useState } from "react";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FORM_PRESETS } from "../lib/formTemplates";
import { FORM_BG_TEMPLATES, getFormBgStyle } from "../lib/formThemes";
import { Action, Dialog, FIcon, plural } from "./FormControls";
import { useFormEditor } from "./useFormEditor";
import { Workflow, FieldRules, DesignOptions } from "./FormWorkflow";
import FormResponses from "./FormResponses";
import FormView from "./FormView";
import "./formBuilder.css";

const TYPES = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  number: "Number",
  calculated: "Calculation",
  select: "Dropdown",
  radio: "Single choice",
  checkbox: "Checkboxes",
  date: "Date",
  rating: "Rating",
};
const choices = (t) => ["select", "radio", "checkbox"].includes(t);
const GROUPS = [
  ["Text & numbers", ["short_text", "long_text", "email", "number", "calculated"]],
  ["Choices", ["select", "radio", "checkbox"]],
  ["Date & rating", ["date", "rating"]],
];
const COLORS = ["#3455ec", "#7047df", "#bf3b80", "#d54050", "#c34925", "#087768", "#141413"];
const id = () => "f-" + crypto.randomUUID();
function newField(type) {
  const label = {
    short_text: "Short answer",
    long_text: "Tell us more",
    email: "Email address",
    number: "Enter a number",
    calculated: "Total",
    radio: "Choose one",
    checkbox: "Select all that apply",
    select: "Select an option",
    rating: "Rate your experience",
    date: "Choose a date",
  };
  return {
    type,
    id: id(),
    label: label[type],
    placeholder: "",
    helpText: "",
    options: choices(type) ? ["Option 1", "Option 2"] : [],
    required: false,
  };
}

function FieldCard({
  previous,
  field: f,
  number,
  active,
  choose,
  change,
  move,
  copy,
  remove,
  last,
  dragRef,
}) {
  const [help, setHelp] = useState(false);
  const options = f.options || [];
  function edit(key, value) {
    change({ [key]: value }, f.id + key);
  }
  function reorder(step, e) {
    e.stopPropagation();
    move(number - 1 + step);
  }
  return (
    <article
      className={"fb-field " + (active ? "fb-active" : "")}
      onClick={choose}
      onDragOver={(e) => {
        if (dragRef.current !== null) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (dragRef.current !== null) move(number - 1, dragRef.current);
        dragRef.current = null;
      }}
    >
      <div className="fm-row fb-fieldbar">
        <span
          className="fb-grip"
          title="Drag to reorder"
          draggable
          onDragStart={(e) => {
            dragRef.current = number - 1;
            e.dataTransfer.setData("text/plain", String(number));
          }}
          onDragEnd={() => (dragRef.current = null)}
        >
          <FIcon name="drag" />
        </span>
        <span className="fb-number">{number}</span>
        <label className="fb-kind">
          <FIcon name={f.type} size={15} />
          <select
            aria-label={"Question " + number + " type"}
            value={f.type}
            onChange={(e) => {
              const type = e.target.value;
              change({
                type,
                options: choices(type) ? (options.length ? options : ["Option 1", "Option 2"]) : [],
              });
            }}
          >
            {Object.entries(TYPES).map(([type, name]) => (
              <option value={type} key={type}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div className="fm-row fm-end fb-field-tools">
          <Action label="Move up" icon="up" disabled={number === 1} onClick={(e) => reorder(-1, e)} />
          <Action label="Move down" icon="down" disabled={last} onClick={(e) => reorder(1, e)} />
          <Action
            label="Duplicate question"
            icon="copy"
            onClick={(e) => {
              e.stopPropagation();
              copy();
            }}
          />
          <Action
            label="Delete question"
            icon="trash"
            onClick={(e) => {
              e.stopPropagation();
              remove();
            }}
          />
        </div>
      </div>
      <div className="fm-row fb-question">
        <input
          aria-label={"Question " + number}
          value={f.label}
          maxLength={200}
          placeholder="Untitled question"
          onFocus={choose}
          onChange={(e) => edit("label", e.target.value)}
        />
        {f.required && <span>*</span>}
      </div>
      {(help || f.helpText) && (
        <input
          aria-label={"Help for question " + number}
          className="fb-help"
          maxLength={240}
          value={f.helpText || ""}
          placeholder="Add a hint for respondents"
          onChange={(e) => edit("helpText", e.target.value)}
        />
      )}
      {choices(f.type) ? (
        <div className="fb-options">
          {options.map((option, i) => (
            <div className="fm-row" key={i}>
              {f.type === "select" ? <span>{i + 1}.</span> : <FIcon name={f.type} size={16} />}
              <input
                className="fm-input"
                aria-label={"Option " + (i + 1)}
                value={option}
                placeholder={"Option " + (i + 1)}
                onChange={(e) =>
                  edit(
                    "options",
                    options.map((o, j) => (i === j ? e.target.value : o)),
                  )
                }
              />
              <Action
                icon="close"
                label="Remove option"
                disabled={options.length < 2}
                onClick={() => change({ options: options.filter((_, j) => i !== j) })}
              />
            </div>
          ))}
          <Action
            label="Add option"
            icon="plus"
            onClick={() => change({ options: [...options, "Option " + (options.length + 1)] })}
          >
            Add option
          </Action>
        </div>
      ) : f.type === "calculated" ? null : f.type === "rating" ? (
        <div className="fm-row fb-stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <FIcon name="rating" key={n} size={24} />
          ))}
        </div>
      ) : f.type === "date" ? (
        <div className="fm-input fm-row">
          Select date <FIcon name="date" />
        </div>
      ) : (
        <input
          className={"fm-input " + (f.type === "long_text" ? "fb-long" : "")}
          aria-label={"Placeholder " + number}
          maxLength={200}
          placeholder={
            f.type === "email"
              ? "name@example.com"
              : f.type === "number"
                ? "Enter a number"
                : "Placeholder text"
          }
          value={f.placeholder || ""}
          onChange={(e) => edit("placeholder", e.target.value)}
        />
      )}
      <FieldRules field={f} previous={previous} change={change} />
      <div className="fm-row fb-bottom">
        <button
          onClick={() => {
            if (help || f.helpText) {
              edit("helpText", "");
              setHelp(false);
            } else setHelp(true);
          }}
        >
          {help || f.helpText ? "Remove hint" : "+ Add hint"}
        </button>
        <label className="fm-end">
          Required
          <input
            type="checkbox"
            checked={!!f.required}
            onChange={(e) => change({ required: e.target.checked })}
          />
        </label>
      </div>
    </article>
  );
}

function Palette({ add, preset }) {
  const [templates, setTemplates] = useState(false);
  return (
    <>
      <div className="fm-switch">
        <Action label="Fields" aria-pressed={!templates} onClick={() => setTemplates(false)}>
          Fields
        </Action>
        <Action label="Templates" aria-pressed={templates} onClick={() => setTemplates(true)}>
          Templates
        </Action>
      </div>
      {templates ? (
        <div className="fb-presets">
          {FORM_PRESETS.map((p) => (
            <button key={p.id} onClick={() => preset(p)} style={{ "--tone": p.themeColor }}>
              <span className="fm-symbol">
                <FIcon name={p.fields[0].type} />
              </span>
              <b>{p.name}</b>
              <small>{plural(p.fields.length, "question")}</small>
            </button>
          ))}
        </div>
      ) : (
        GROUPS.map(([heading, types]) => (
          <div key={heading} className="fb-group">
            <h4>{heading}</h4>
            {types.map((t) => (
              <button key={t} onClick={() => add(t)}>
                <span className="fm-symbol">
                  <FIcon name={t} />
                </span>
                {TYPES[t]}
                <FIcon name="plus" size={14} />
              </button>
            ))}
          </div>
        ))
      )}
    </>
  );
}

function Settings({ form, update, share, pane, setPane }) {
  return (
    <>
      <div className="fm-switch">
        {["Design", "Settings"].map((t) => (
          <Action key={t} label={t} aria-pressed={pane === t} onClick={() => setPane(t)}>
            {t}
          </Action>
        ))}
      </div>
      {pane === "Design" ? (
        <>
          <DesignOptions form={form} update={update} />
          <h4>Theme color</h4>
          <div className="fb-colors">
            {COLORS.map((c) => (
              <button
                key={c}
                title={c}
                aria-label={"Use " + c}
                style={{ background: c }}
                onClick={() => update({ themeColor: c })}
              >
                {c === form.themeColor && <FIcon name="check" size={15} />}
              </button>
            ))}
          </div>
          <label className="fb-custom">
            <input
              type="color"
              value={form.themeColor}
              onChange={(e) => update({ themeColor: e.target.value }, "color")}
            />
            {form.themeColor.toUpperCase()}
            <small className="fm-end">Custom</small>
          </label>
          <div className="fm-row">
            <h4>Background</h4>
            <Action
              icon="refresh"
              label="Random background"
              className="fm-end"
              onClick={() => {
                const others = FORM_BG_TEMPLATES.filter((t) => t.id !== form.bgTemplate);
                const choice = others[Math.floor(Math.random() * others.length)];
                update({ themeColor: choice.accent, bgTemplate: choice.id });
              }}
            >
              Random
            </Action>
          </div>
          <div className="fb-scenes">
            {FORM_BG_TEMPLATES.map((t) => (
              <button
                aria-pressed={form.bgTemplate === t.id}
                key={t.id}
                onClick={() => update({ bgTemplate: t.id })}
              >
                <span style={t.style}>{form.bgTemplate === t.id && <FIcon name="check" />}</span>
                {t.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h4>After submission</h4>
          <label>
            Submit button text
            <input
              className="fm-input"
              maxLength={60}
              value={form.submitLabel}
              onChange={(e) => update({ submitLabel: e.target.value }, "submitLabel")}
            />
          </label>
          <label>
            Thank-you message
            <textarea
              className="fm-input"
              rows={5}
              maxLength={400}
              value={form.thankYouMessage}
              onChange={(e) => update({ thankYouMessage: e.target.value }, "thanks")}
            />
          </label>
          <h4>Public link</h4>
          {form.published ? (
            <a className="fm-row fb-link" target="_blank" href={"/f/" + form.slug} rel="noreferrer">
              /f/{form.slug}
              <FIcon name="external" />
            </a>
          ) : (
            <p>Publish this draft to accept responses.</p>
          )}
          <Action icon="link" label="Sharing settings" onClick={share}>
            Sharing settings
          </Action>
        </>
      )}
    </>
  );
}

export default function FormBuilderClient({ formId, initialTab = "builder" }) {
  const editor = useFormEditor(formId);
  if (editor.error)
    return (
      <div className="fm fm-empty">
        {editor.error}
        <Link href="/dashboard/forms">Back to forms</Link>
      </div>
    );
  if (!editor.form) return <div className="fm fm-empty">Loading form…</div>;
  return <Builder {...editor} initialTab={initialTab} />;
}

function Builder({ form, update, status, flush, canUndo, canRedo, travel, initialTab }) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [active, setActive] = useState(form.fields[0]?.id);
  const [drawer, setDrawer] = useState("");
  const [pane, setPane] = useState("Design");
  const [dialog, setDialog] = useState(null);
  const [copied, setCopied] = useState("");
  const dragRef = useRef(null);
  const canvas = useRef(null);
  const { fields } = form;
  const url = form.publicUrl;
  function insert(field, idx = fields.length) {
    const next = fields.slice();
    next.splice(idx, 0, field);
    update({ fields: next });
    setActive(field.id);
    setDrawer("");
    requestAnimationFrame(() =>
      canvas.current
        ?.querySelectorAll(".fb-field")
        [idx]?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
    );
  }
  function move(to, from) {
    if (to === from || to < 0 || to >= fields.length) return;
    const next = fields.slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update({ fields: next });
    setActive(item.id);
  }
  function applyPreset(p) {
    const next = p.fields.map((f) => ({ ...newField(f.type), ...f }));
    update({
      title: p.title,
      description: p.description,
      fields: next,
      themeColor: p.themeColor,
      bgTemplate: p.bgTemplate,
    });
    setActive(next[0]?.id);
    setDialog(null);
    setDrawer("");
    canvas.current?.scrollTo(0, 0);
  }
  function share() {
    setCopied("");
    setDialog("share");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Copied");
    } catch {
      setCopied("Select and copy the link above.");
    }
  }
  const menu = [
    ["builder", "Builder", "grid"],
    ["preview", "Preview", "preview"],
    ["workflow", "Workflow", "workflow"],
    ["responses", "Responses", "responses"],
  ];
  return (
    <div className="fm fb" style={{ "--tone": form.themeColor }}>
      <header className="fb-top">
        <div className="fm-row fb-title">
          <Link
            href="/dashboard/forms"
            title="Back to forms"
            className="fm-btn"
            onClick={async (e) => {
              if (e.ctrlKey || e.metaKey || status === "Saved") return;
              e.preventDefault();
              if (await flush()) router.push("/dashboard/forms");
            }}
          >
            <FIcon name="back" />
          </Link>
          <span className="fm-symbol">
            <FIcon name="brief" size={19} />
          </span>
          <input
            aria-label="Form name"
            maxLength={160}
            value={form.title}
            placeholder="Untitled Form"
            onChange={(e) => update({ title: e.target.value }, "title")}
          />
          <Action icon="undo" label="Undo" disabled={!canUndo} onClick={() => travel(false)} />
          <Action icon="redo" label="Redo" disabled={!canRedo} onClick={() => travel(true)} />
        </div>
        <nav className="fm-switch">
          {menu.map(([key, name, icon]) => (
            <Action
              icon={icon}
              key={key}
              label={name}
              aria-pressed={tab === key}
              onClick={() => {
                setTab(key);
                setDrawer("");
              }}
            >
              {name}
            </Action>
          ))}
        </nav>
        <div className="fm-row fb-share">
          <button
            className={"fb-save " + (status === "Retry save" ? "fm-danger" : "")}
            onClick={() => flush()}
            aria-live="polite"
          >
            {status === "Saved" && <FIcon name="check" size={14} />}
            {status}
          </button>
          <button className={"fm-badge " + (form.published ? "is-live" : "")} onClick={share}>
            {form.published ? "Live" : "Draft"}
          </button>
          <Action
            label={form.published ? "Share" : "Publish"}
            icon="link"
            className="fm-primary"
            onClick={share}
          >
            {form.published ? "Share" : "Publish"}
          </Action>
          <Suspense fallback={null}>
            <UserButton />
          </Suspense>
        </div>
      </header>

      {tab === "preview" ? (
        <FormView preview form={form} />
      ) : tab === "workflow" ? (
        <Workflow form={form} update={update} flush={flush} />
      ) : tab === "responses" ? (
        <FormResponses form={form} />
      ) : (
        <>
          <div className="fb-mobile">
            <Action
              label="Add fields"
              icon="plus"
              onClick={() => setDrawer(drawer === "fields" ? "" : "fields")}
            >
              Fields
            </Action>
            <Action
              label="Design and settings"
              icon="settings"
              onClick={() => setDrawer(drawer === "settings" ? "" : "settings")}
            >
              Design &amp; settings
            </Action>
          </div>
          <div className="fb-layout">
            {drawer && (
              <button aria-label="Close drawer" className="fb-shade" onClick={() => setDrawer("")} />
            )}
            <aside className={"fb-left " + (drawer === "fields" ? "open" : "")}>
              <Palette add={(t) => insert(newField(t))} preset={setDialog} />
            </aside>
            <main
              ref={canvas}
              className="fb-canvas"
              key={form.bgTemplate}
              style={getFormBgStyle(form.bgTemplate)}
            >
              <div className="fb-sheet">
                <div className="fb-heading">
                  <input
                    value={form.title}
                    aria-label="Form title"
                    maxLength={160}
                    placeholder="Untitled Form"
                    onChange={(e) => update({ title: e.target.value }, "title")}
                  />
                  <textarea
                    aria-label="Description"
                    rows={2}
                    placeholder="Add a description for respondents"
                    maxLength={1000}
                    value={form.description}
                    onChange={(e) => update({ description: e.target.value }, "description")}
                  />
                  <div className="fm-row">
                    <small>{plural(fields.length, "question")}</small>
                    <small>·</small>
                    <small>{fields.filter((f) => f.required).length} required</small>
                  </div>
                </div>
                {fields.map((field, i) => (
                  <FieldCard
                    previous={fields.slice(0, i)}
                    key={field.id}
                    field={field}
                    number={i + 1}
                    active={active === field.id}
                    choose={() => setActive(field.id)}
                    last={i === fields.length - 1}
                    dragRef={dragRef}
                    change={(patch, key) =>
                      update({ fields: fields.map((f, j) => (j === i ? { ...f, ...patch } : f)) }, key)
                    }
                    move={(to, from = i) => move(to, from)}
                    copy={() => insert({ ...field, id: id() }, i + 1)}
                    remove={() => {
                      update({ fields: fields.filter((_, j) => j !== i) });
                      setActive((fields[i + 1] || fields[i - 1])?.id);
                    }}
                  />
                ))}
                <Action
                  label="Add question"
                  className="fb-add"
                  icon="plus"
                  onClick={() => insert(newField("short_text"))}
                >
                  Add question
                </Action>
                <button
                  className="fb-submit"
                  title="Edit submit button text"
                  onClick={() => {
                    setPane("Settings");
                    setDrawer("settings");
                  }}
                >
                  {form.submitLabel || "Submit response"}
                  <FIcon name="go" />
                </button>
              </div>
            </main>
            <aside className={"fb-right " + (drawer === "settings" ? "open" : "")}>
              <Settings {...{ form, update, share, pane, setPane }} />
            </aside>
          </div>
        </>
      )}
      {dialog === "share" ? (
        <Dialog title="Share form" close={() => setDialog(null)}>
          <h3>{form.title}</h3>
          {form.published ? (
            <>
              <p>Anyone with the public link can respond.</p>
              <input
                className="fm-input"
                aria-label="Public link"
                readOnly
                value={url}
                onFocus={(e) => e.target.select()}
              />
              <div className="fm-row">
                <a className="fm-btn" target="_blank" href={"/f/" + form.slug} rel="noreferrer">
                  <FIcon name="external" />
                  Open form
                </a>
                <Action
                  className="fm-primary fm-end"
                  label="Copy link"
                  disabled={status !== "Saved"}
                  onClick={copy}
                  icon="copy"
                >
                  {copied === "Copied" ? "Copied" : "Copy link"}
                </Action>
              </div>
              {copied && <small role="status">{copied}</small>}
              <Action className="fm-danger" label="Unpublish" onClick={() => update({ published: false })}>
                Unpublish
              </Action>
            </>
          ) : (
            <>
              <p>This draft is private. Publish it to let anyone with the link submit responses.</p>
              <Action
                className="fm-primary"
                label="Publish form"
                disabled={!fields.length}
                onClick={() => update({ published: true })}
              >
                Publish form
              </Action>
              {!fields.length && <small>Add at least one question before publishing.</small>}
            </>
          )}
          {status === "Retry save" && (
            <Action label="Retry save" onClick={() => flush()}>
              Retry save
            </Action>
          )}
        </Dialog>
      ) : (
        dialog && (
          <Dialog title={dialog.name} close={() => setDialog(null)}>
            <p>
              This replaces the title, description, design and questions. Existing answers may no longer
              match the new questions.
            </p>
            <ol>
              {dialog.fields.map((f) => (
                <li key={f.label}>{f.label}</li>
              ))}
            </ol>
            <Action label="Apply template" className="fm-primary" onClick={() => applyPreset(dialog)}>
              Apply template
            </Action>
          </Dialog>
        )
      )}
    </div>
  );
}
