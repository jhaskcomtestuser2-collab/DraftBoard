"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "./Icons";
import { useStudioProject } from "./useStudioProject";
import { buildDeck, deckTemplate, DECK_FORMAT } from "../lib/studioDeck";
import { createStarterPage } from "../lib/studioPresets";
import { alignItems, clamp, fitPages } from "../lib/studioGeometry";
import { Glyph, Tool, Color, Modal } from "./StudioControls";
import StudioStage from "./StudioStage";
import StudioExport, { readImageFile } from "./StudioExport";
import StudioPresenterOverlay from "./StudioPresenterOverlay";
import StudioLibrary, { textPreset } from "./StudioLibrary";
import StudioProperties, { TextTools } from "./StudioProperties";
import { Preview } from "./StudioArtwork";
import "./studio.css";

const tabs = ["Templates", "Elements", "Text", "Uploads", "Background", "Brand", "Layers", "Resize"];
const newId = () => crypto.randomUUID();

export default function StudioEditorClient({ designId }) {
  const project = useStudioProject(designId);
  if (project.error)
    return (
      <div className="ds-loading">
        {project.error}
        <Link href="/dashboard/studio">Back to Design Studio</Link>
      </div>
    );
  if (!project.design) return <div className="ds-loading">Loading Design Studio…</div>;
  return <Editor {...project} />;
}

function Editor({ design, index, setIndex, commit, travel, canUndo, canRedo, flush, status }) {
  const router = useRouter();
  const { width, height, title, pages } = design;
  const page = pages[index];
  const { elements } = page;
  const [tab, setTab] = useState(() => (window.innerWidth > 850 ? "templates" : ""));
  const [manualZoom, setManualZoom] = useState(null);
  const [size, setSize] = useState({ width: 760, height: 480 });
  const [ids, setIds] = useState([]);
  const [editing, setEditing] = useState(null);
  const [grid, setGrid] = useState(false);
  const [snap, setSnap] = useState(true);
  const [notes, setNotes] = useState(false);
  const [modal, setModal] = useState("");
  const [uploads, setUploads] = useState([]);
  const [notice, setNotice] = useState("");
  const workspace = useRef(null);
  const activePage = useRef(null);
  const clipboard = useRef([]);
  const latestAdd = useRef(null);
  const items = elements.filter((el) => ids.includes(el.id));
  const el = items.length === 1 ? items[0] : null;
  const grouped =
    items.length > 1 && !!items[0].groupId && items.every((item) => item.groupId === items[0].groupId);
  const locked = items.some((item) => item.locked);
  const zoom =
    manualZoom ?? Math.max(0.01, Math.min((size.width - 76) / width, (size.height - 100) / height, 2));

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(workspace.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    activePage.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [index]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5200);
    return () => clearTimeout(timer);
  }, [notice]);

  function select(next) {
    setIds(next);
    setEditing(null);
  }
  function closeSmall() {
    if (window.innerWidth <= 850) setTab("");
  }
  function switchTab(name) {
    setTab(tab === name ? "" : name);
  }
  function updatePage(changes, merge) {
    commit({ pages: pages.map((p, i) => (i === index ? { ...p, ...changes } : p)) }, index, merge);
  }
  function replace(next, merge) {
    updatePage({ elements: elements.map((item) => next.find((n) => n.id === item.id) || item) }, merge);
  }
  function adjust(item, changes, merge) {
    replace([{ ...item, ...changes }], merge && item.id + merge);
  }
  function patch(changes, merge) {
    if (!items.length || (locked && changes.locked !== false)) return;
    if (items.every((item) => Object.keys(changes).every((k) => item[k] === changes[k]))) return;
    replace(
      items.map((item) => ({ ...item, ...changes })),
      merge && ids.join() + merge,
    );
  }
  function move(item, direction) {
    const list = elements.slice();
    const i = list.indexOf(item),
      j = i + direction;
    if (!list[j] || item.locked) return;
    [list[i], list[j]] = [list[j], list[i]];
    updatePage({ elements: list });
  }
  function add(props) {
    const item = {
      id: newId(),
      opacity: 1,
      rotation: 0,
      locked: false,
      visible: true,
      animation: "fade",
      ...props,
    };
    const scale = Math.min(1, (width * 0.9) / item.width, (height * 0.9) / item.height);
    for (const k of ["width", "height", "fontSize", "letterSpacing", "strokeWidth", "borderRadius"])
      if (item[k]) item[k] *= scale;
    item.x = Math.round((width - item.width) / 2);
    item.y = Math.round((height - item.height) / 2);
    updatePage({ elements: [...elements, item] });
    select([item.id]);
    closeSmall();
  }
  useEffect(() => {
    latestAdd.current = add;
  });
  async function addFile(file, url) {
    if (!file && !url) return;
    try {
      if (file && (!file.type.startsWith("image/") || file.size > 6000000))
        throw new Error("Choose an image smaller than 6 MB.");
      const src = file ? await readImageFile(file) : url;
      const img = new Image();
      img.src = src;
      await img.decode();
      const scale = Math.min(1, (width * 0.7) / img.naturalWidth, (height * 0.7) / img.naturalHeight);
      const image = {
        name: file?.name || "Image",
        type: "image",
        src,
        width: Math.max(1, Math.round(img.naturalWidth * scale)),
        height: Math.max(1, Math.round(img.naturalHeight * scale)),
      };
      setUploads((prev) => [image, ...prev.filter((i) => i.src !== src)]);
      latestAdd.current(image);
    } catch (err) {
      setNotice(err.name === "Error" ? err.message : "Could not load this image. Try another file or URL.");
    }
  }
  function duplicate(source = items) {
    const groups = new Map();
    const copies = source
      .filter((item) => !item.locked)
      .map((item) => {
        if (item.groupId && !groups.has(item.groupId)) groups.set(item.groupId, newId());
        return { ...item, id: newId(), groupId: groups.get(item.groupId), x: item.x + 20, y: item.y + 20 };
      });
    if (!copies.length) return;
    updatePage({ elements: [...elements, ...copies] });
    select(copies.map((i) => i.id));
  }
  function remove() {
    if (!items.length || locked) return;
    updatePage({ elements: elements.filter((item) => !ids.includes(item.id)) });
    select([]);
  }
  function resize(fmt) {
    commit({ pages: fitPages(design, fmt), width: fmt.width, height: fmt.height, formatId: fmt.id });
    setManualZoom(null);
    select([]);
    closeSmall();
  }
  function changePage(action) {
    const list = pages.slice();
    let next = index;
    if (action === "delete") {
      if (list.length < 2) return;
      list.splice(index, 1);
      next = Math.min(index, list.length - 1);
    } else if (action === "new" || action === "duplicate") {
      next++;
      list.splice(
        next,
        0,
        action === "new"
          ? createStarterPage()
          : {
              ...page,
              id: newId(),
              name: page.name ? page.name + " copy" : "",
              elements: elements.map((item) => ({ ...item, id: newId() })),
            },
      );
    } else {
      next += action;
      if (!list[next]) return;
      [list[next], list[index]] = [page, list[next]];
    }
    commit({ pages: list }, next);
    select([]);
  }
  function history(redo) {
    travel(redo);
    select([]);
  }
  function zoomTo(n) {
    setManualZoom(n === null ? null : clamp(n, 0.03, 3));
  }
  function onKey(e) {
    if (modal || e.defaultPrevented || e.target.closest("input,textarea,select,[contenteditable]")) return;
    const cmd = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (cmd && k === "z") history(e.shiftKey);
    else if (cmd && k === "y") history(true);
    else if (cmd && k === "s") void flush();
    else if (cmd && k === "a")
      select(elements.filter((i) => i.visible !== false && !i.locked).map((i) => i.id));
    else if (cmd && k === "g" && items.length > 1) patch({ groupId: grouped ? null : newId() });
    else if (cmd && k === "d" && items.length) duplicate();
    else if (cmd && k === "c" && items.length) clipboard.current = items;
    else if (cmd && k === "v" && clipboard.current.length) duplicate(clipboard.current);
    else if (cmd && k === "0") zoomTo(null);
    else if (cmd) return;
    else if (k === "escape") {
      select([]);
      setTab("");
    } else if (k === "t") add(textPreset("Your text", 40));
    else if (k === "?") setModal("keys");
    else if (k === "delete" || k === "backspace") remove();
    else if (k === "enter" && el?.type === "text" && !locked && e.target.tagName !== "BUTTON")
      setEditing(el.id);
    else if (arrows[k] && items.length && !locked) {
      const [x, y] = arrows[k],
        n = e.shiftKey ? 10 : 1;
      replace(
        items.map((i) => ({ ...i, x: i.x + x * n, y: i.y + y * n })),
        "nudge" + ids.join(),
      );
    } else return;
    e.preventDefault();
  }
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const tools = {
    items,
    patch,
    move,
    align: (axis, factor) => replace(alignItems(items, axis, factor, width, height)),
  };
  function insertSlides(slides) {
    const additions = slides.map((slide) => ({
      ...slide,
      id: newId(),
      elements: slide.elements.map((item) => ({ ...item, id: newId() })),
    }));
    const next = pages.slice();
    next.splice(index + 1, 0, ...additions);
    commit({ pages: next }, index + 1);
    select([]);
    closeSmall();
    setNotice(additions.length + " slides added");
  }
  const extend =
    design.formatId === DECK_FORMAT && pages.length === 1
      ? () => insertSlides(buildDeck(deckTemplate(page.templateId || page.id, page.background)).slice(1))
      : null;
  const apply = (template) => {
    updatePage({
      templateId: template.templateId || template.id,
      background: template.background,
      backgroundSize: "auto",
      elements: template.elements.map((item) => ({ ...item, id: newId() })),
    });
    select([]);
    closeSmall();
  };
  return (
    <div className="ds ds-editor">
      <header className="ds-top">
        <Link
          href="/dashboard/studio"
          aria-label="Back to Design Studio"
          onClick={async (e) => {
            if (e.metaKey || e.ctrlKey || status === "Saved") return;
            e.preventDefault();
            if (await flush()) router.push("/dashboard/studio");
          }}
        >
          <BrandMark className="h-8 w-8" />
        </Link>
        <strong className="ds-desktop">Design Studio</strong>
        <span className="ds-divider" />
        <Tool icon="undo" label="Undo" disabled={!canUndo} onClick={() => history(false)} />
        <Tool icon="redo" label="Redo" disabled={!canRedo} onClick={() => history(true)} />
        <button
          className={"ds-status " + (status === "Retry save" ? "failed" : "")}
          onClick={() => flush()}
          aria-live="polite"
        >
          {status === "Saved" && <Glyph name="check" size={15} />}
          {status}
        </button>
        <input
          className="ds-title"
          aria-label="Design name"
          value={title}
          placeholder="Untitled design"
          maxLength={140}
          onChange={(e) => commit({ title: e.target.value }, index, "title")}
        />
        <Tool icon="present" label="Present" onClick={() => setModal("present")}>
          <span className="ds-desktop">Present</span>
        </Tool>
        <Tool icon="download" label="Download" className="ds-download" onClick={() => setModal("download")}>
          <span className="ds-desktop">Download</span>
        </Tool>
      </header>
      <div className="ds-body">
        <nav className="ds-rail" aria-label="Design tools">
          {tabs.map((label) => {
            const name = label.toLowerCase();
            return (
              <button key={name} aria-pressed={tab === name} onClick={() => switchTab(name)}>
                <Glyph name={name} size={22} />
                {label}
              </button>
            );
          })}
        </nav>
        {tab && (
          <aside className="ds-panel">
            <div className="ds-row">
              <h2>{tab}</h2>
              <Tool className="ds-end" label="Close panel" icon="close" onClick={() => setTab("")} />
            </div>
            <div key={tab} className="ds-content">
              {tab === "properties" ? (
                <StudioProperties key={ids.join()} {...tools} />
              ) : (
                <StudioLibrary
                  {...{
                    ...tools,
                    tab,
                    design,
                    page,
                    select,
                    add,
                    addFile,
                    uploads,
                    adjust,
                    resize,
                    apply,
                    insertSlides,
                    extend,
                    updatePage,
                  }}
                />
              )}
            </div>
          </aside>
        )}
        <main className="ds-main">
          <div className="ds-bar">
            {items.length ? (
              <>
                {!locked && (
                  <>
                    <Tool
                      icon="properties"
                      label="Properties"
                      aria-pressed={tab === "properties"}
                      onClick={() => switchTab("properties")}
                    >
                      Edit
                    </Tool>
                    {el?.type === "text" && <TextTools el={el} patch={patch} />}
                    {el?.type === "shape" && (
                      <Color label="Fill" value={el.fill} onChange={(fill) => patch({ fill }, "fill")} />
                    )}
                    {el?.type === "image" && (
                      <Tool label="Image filters" onClick={() => setTab("properties")}>
                        Crop &amp; filters
                      </Tool>
                    )}
                    {!el && (
                      <>
                        <span>{items.length} selected</span>
                        <Tool
                          label={grouped ? "Ungroup" : "Group"}
                          onClick={() => patch({ groupId: grouped ? null : newId() })}
                        >
                          {grouped ? "Ungroup" : "Group"}
                        </Tool>
                      </>
                    )}
                    <span className="ds-divider" />
                    <Tool icon="layers" label="Layers" onClick={() => switchTab("layers")} />
                    <Tool icon="copy" label="Duplicate" onClick={() => duplicate()} />
                    <Tool icon="trash" label="Delete" onClick={remove} />
                  </>
                )}
                <Tool
                  icon={locked ? "unlock" : "lock"}
                  label={locked ? "Unlock" : "Lock"}
                  onClick={() => patch({ locked: !locked })}
                >
                  {locked ? "Unlock" : ""}
                </Tool>
              </>
            ) : (
              <>
                <Color
                  label="Background color"
                  value={page.background}
                  onChange={(background) => updatePage({ background, backgroundSize: "auto" }, "background")}
                />
                <Tool label="Background" onClick={() => switchTab("background")}>
                  Background
                </Tool>
                <span className="ds-divider" />
                <Tool icon="resize" label="Resize" onClick={() => switchTab("resize")}>
                  {width} × {height} px
                </Tool>
                <Tool icon="grid" label="Grid" aria-pressed={grid} onClick={() => setGrid(!grid)}>
                  Grid
                </Tool>
                <Tool label="Snap to guides" aria-pressed={snap} onClick={() => setSnap(!snap)}>
                  Snap
                </Tool>
              </>
            )}
          </div>

          <div
            className="ds-workspace"
            ref={workspace}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                select([]);
                closeSmall();
              }
            }}
          >
            <div className="ds-canvas" style={{ width: width * zoom }}>
              <div className="ds-pagebar">
                <span>Page {index + 1}</span>
                <input
                  aria-label="Page name"
                  value={page.name || ""}
                  placeholder="Add page title"
                  onChange={(e) => updatePage({ name: e.target.value }, "pageTitle")}
                />
                <Tool icon="left" label="Move page left" disabled={!index} onClick={() => changePage(-1)} />
                <Tool
                  icon="right"
                  label="Move page right"
                  disabled={index === pages.length - 1}
                  onClick={() => changePage(1)}
                />
                <Tool icon="copy" label="Duplicate page" onClick={() => changePage("duplicate")} />
                <Tool
                  icon="trash"
                  label="Delete page"
                  disabled={pages.length === 1}
                  onClick={() => changePage("delete")}
                />
                <Tool icon="plus" label="Insert page" onClick={() => changePage("new")} />
              </div>
              <StudioStage
                key={page.id}
                {...{
                  page,
                  width,
                  height,
                  zoom,
                  ids,
                  select,
                  replace,
                  edit: setEditing,
                  editing,
                  patch,
                  grid,
                  snap,
                  onDropImage: addFile,
                }}
              />
            </div>
          </div>
          {notes && (
            <textarea
              className="ds-input ds-notes"
              rows={3}
              placeholder="Speaker notes"
              aria-label="Speaker notes"
              value={page.speakerNotes || ""}
              onChange={(e) => updatePage({ speakerNotes: e.target.value }, "notes")}
            />
          )}
          <div className="ds-strip">
            {pages.map((p, i) => (
              <button
                ref={index === i ? activePage : null}
                title={p.name || "Page " + (i + 1)}
                aria-label={"Go to page " + (i + 1)}
                aria-pressed={index === i}
                key={p.id}
                onClick={() => {
                  setIndex(i);
                  select([]);
                }}
              >
                <Preview page={p} width={width} height={height} />
                <span>{i + 1}</span>
              </button>
            ))}
            {extend && (
              <Tool icon="plus" className="ds-extend" label="Add 7 slides" onClick={extend}>
                Add 7 slides
              </Tool>
            )}
            <Tool icon="plus" label="Add page" onClick={() => changePage("new")} />
          </div>
          <footer className="ds-footer">
            <Tool icon="notes" label="Speaker notes" aria-pressed={notes} onClick={() => setNotes(!notes)}>
              Notes
            </Tool>
            <span className="ds-desktop">
              Page {index + 1} of {pages.length}
            </span>
            <Tool className="ds-end" icon="minus" label="Zoom out" onClick={() => zoomTo(zoom / 1.2)} />
            <input
              type="range"
              min={3}
              max={300}
              value={Math.round(zoom * 100)}
              aria-label="Zoom"
              onChange={(e) => zoomTo(+e.target.value / 100)}
            />
            <Tool icon="plus" label="Zoom in" onClick={() => zoomTo(zoom * 1.2)} />
            <span>{Math.round(zoom * 100)}%</span>
            <Tool label="Fit to screen" aria-pressed={!manualZoom} onClick={() => zoomTo(null)}>
              Fit
            </Tool>
            <Tool label="Keyboard shortcuts" onClick={() => setModal("keys")}>
              ?
            </Tool>
          </footer>
        </main>
      </div>
      {notice && (
        <div role="alert" className="ds-notice">
          {notice}
        </div>
      )}
      {modal === "present" && (
        <StudioPresenterOverlay
          open
          onClose={() => setModal("")}
          pages={pages}
          width={width}
          height={height}
          initialIndex={index}
        />
      )}
      {modal === "download" && <StudioExport design={design} index={index} onClose={() => setModal("")} />}
      {modal === "keys" && (
        <Modal title="Keyboard shortcuts" onClose={() => setModal("")}>
          {Object.entries({
            "Double-click": "Edit text",
            "Shift + click": "Select multiple layers",
            "Drag empty area": "Select enclosed layers",
            "Shift + rotate": "Rotate in 15° steps",
            "Alt + drag": "Ignore guides",
            T: "Add text",
            "Ctrl / ⌘ + A": "Select all",
            "Ctrl / ⌘ + C / V": "Copy / paste layers",
            "Ctrl / ⌘ + D": "Duplicate",
            "Ctrl / ⌘ + G": "Group / ungroup",
            "Arrow keys": "Move by 1 px",
            "Shift + arrows": "Move by 10 px",
            Delete: "Remove selection",
            "Ctrl / ⌘ + Z": "Undo",
            "Ctrl / ⌘ + Shift + Z": "Redo",
            "Ctrl / ⌘ + S": "Save",
            "Ctrl / ⌘ + 0": "Fit design",
          }).map(([key, action]) => (
            <div className="ds-row" key={key}>
              {action}
              <kbd className="ds-end">{key}</kbd>
            </div>
          ))}
        </Modal>
      )}
    </div>
  );
}
