import { buildDeck, DECK_FORMAT } from "../lib/studioDeck";
import { memo, useMemo, useState } from "react";
import { DEFAULT_BRAND_KIT, STUDIO_FORMATS, STUDIO_GRADIENTS } from "../lib/studioPresets";
import { STUDIO_ELEMENTS, STUDIO_ELEMENT_CATEGORIES } from "../lib/studioElements";
import {
  getTemplatesForFormat,
  templateMatches,
  templatePage,
  STUDIO_TEMPLATE_LAYOUTS,
} from "../lib/studioTemplateLibrary";
import { Preview, CLIPS, TemplatePreview, textStyle } from "./StudioArtwork";
import { Color, CustomSize, Glyph, Tool } from "./StudioControls";

const shapes = Object.keys(CLIPS).map((shape, i) => ({
  name: shape[0].toUpperCase() + shape.slice(1),
  id: shape,
  category: "Shapes",
  props: {
    type: "shape",
    shape,
    width: 220,
    height: 220,
    fill: ["#fe7449", "#7943ff", "#ffaf28", "#fc629b", "#14b899", "#294be3"][i],
  },
}));
const library = [...shapes, ...STUDIO_ELEMENTS];

export function textPreset(text = "Add a heading", size = 64, extra = {}) {
  return {
    name: "Text",
    type: "text",
    text,
    fontSize: size,
    fontWeight: 700,
    width: Math.max(300, size * 8),
    height: size * 1.5,
    color: "#171726",
    textAlign: "center",
    lineHeight: 1.1,
    ...extra,
  };
}

const styles = [
  textPreset(),
  textPreset("Add a subheading", 38, { fontWeight: 600, width: 480 }),
  textPreset("Add body text", 24, { fontWeight: 400 }),
  textPreset("Editorial", 78, { fontFamily: "Georgia, serif", fontStyle: "italic", fontWeight: 400 }),
  textPreset("OUTLINE", 68, { effect: "outline", letterSpacing: 3 }),
  textPreset("GLOW", 64, { effect: "neon", color: "#8059ff", letterSpacing: 6 }),
  textPreset("NEW RELEASE", 22, {
    bgPill: "#3d47eb",
    color: "#ffffff",
    height: 60,
    width: 240,
    letterSpacing: 2,
  }),
];

function Filter({ query, setQuery, category, setCategory, options, placeholder }) {
  return (
    <>
      <label className="ds-search">
        <Glyph name="search" />
        <input
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="ds-chips">
        {options.map((opt) => (
          <button key={opt} aria-pressed={category === opt} onClick={() => setCategory(opt)}>
            {opt}
          </button>
        ))}
      </div>
    </>
  );
}

// Interleave layouts and palettes so neighboring thumbnails show different styles.
function templateOrder(t) {
  const n = Number(t.id.slice(-2)) - 1;
  const layout = Math.floor(n / 10);
  return ((n - layout * 2 + 10) % 10) * 5 + layout;
}

const Templates = memo(function Templates({ formatId, width, height, apply, insertSlides, extend }) {
  const [chosen, setChosen] = useState(null);
  const deck = useMemo(() => (chosen ? buildDeck(chosen) : []), [chosen]);
  const presentation = formatId === DECK_FORMAT;
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const format = useMemo(() => ({ width, height }), [width, height]);
  const templates = useMemo(
    () => getTemplatesForFormat(formatId).sort((a, b) => templateOrder(a) - templateOrder(b)),
    [formatId],
  );
  const results = templates.filter(
    (t) => (category === "All" || t.layout === category) && templateMatches(t, query),
  );
  if (chosen && presentation)
    return (
      <>
        <Tool icon="left" label="All templates" onClick={() => setChosen(null)}>
          All templates
        </Tool>
        <h4>{chosen.title}</h4>
        <button className="ds-primary" onClick={() => insertSlides(deck)}>
          Insert all 8 slides
        </button>
        <p>Insert the deck after this slide, or choose one layout to apply to the current slide.</p>
        <div className="ds-templates">
          {deck.map((slide, i) => (
            <button key={slide.id} onClick={() => apply(slide)}>
              <div style={{ aspectRatio: "16/9" }}>
                <Preview page={slide} width={width} height={height} />
              </div>
              <span>
                {i + 1}. {slide.name}
              </span>
            </button>
          ))}
        </div>
      </>
    );
  return (
    <>
      {extend && (
        <button className="ds-primary" onClick={extend}>
          Keep this slide + add 7 more
        </button>
      )}
      <Filter
        {...{ query, setQuery, category, setCategory }}
        options={STUDIO_TEMPLATE_LAYOUTS}
        placeholder="Search templates"
      />
      <p>
        {presentation
          ? "Choose a deck to preview all 8 slide layouts."
          : "Apply to the current page. Undo to restore it."}
      </p>
      <div className={"ds-templates " + (width / height > 2 ? "ds-wide" : "")}>
        {results.map((t) => (
          <button
            key={t.id}
            title={t.title + " · " + t.layout}
            onClick={() => (presentation ? setChosen(t) : apply(templatePage(t, format)))}
          >
            <div style={{ aspectRatio: width + "/" + height }}>
              <TemplatePreview tpl={t} format={format} />
            </div>
            <span>{t.theme}</span>
          </button>
        ))}
      </div>
      {!results.length && <p>No matching templates.</p>}
    </>
  );
});

function Elements({ add }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const results = library.filter(
    (item) =>
      (category === "All" || item.category === category) &&
      item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <Filter
        {...{ query, setQuery, category, setCategory }}
        options={STUDIO_ELEMENT_CATEGORIES}
        placeholder="Search elements"
      />
      <div className="ds-elements">
        {results.map((item) => {
          const { shape, fill } = item.props;
          return (
            <button key={item.id} title={item.name} onClick={() => add({ name: item.name, ...item.props })}>
              <div>
                <span
                  style={
                    item.previewStyle || { background: fill, clipPath: CLIPS[shape], color: item.props.color }
                  }
                >
                  {item.previewText}
                </span>
              </div>
              {item.name}
            </button>
          );
        })}
      </div>
      {!results.length && <p>No matching elements.</p>}
    </>
  );
}

function Brand({ add, items, patch, setBackground }) {
  const [kit, setKit] = useState(() => {
    try {
      return { ...DEFAULT_BRAND_KIT, ...JSON.parse(localStorage.getItem("draftboard:brandKit")) };
    } catch {
      return DEFAULT_BRAND_KIT;
    }
  });
  const [color, setColor] = useState("#7142fb");
  function save(changes) {
    const next = { ...kit, ...changes };
    setKit(next);
    try {
      localStorage.setItem("draftboard:brandKit", JSON.stringify(next));
    } catch {}
  }
  const target = items[0]?.type;
  return (
    <>
      <h4>Brand colors</h4>
      <div className="ds-swatches">
        {kit.colors.map((c) => (
          <button
            title={"Apply " + c}
            key={c}
            style={{ background: c }}
            disabled={items.some((el) => el.locked || el.type !== target || el.type === "image")}
            onClick={() =>
              target ? patch(target === "text" ? { color: c } : { fill: c }) : setBackground(c)
            }
          />
        ))}
      </div>
      <p>Select text or shapes to recolor them. Clear your selection to change the page color.</p>
      <div className="ds-row">
        <Color value={color} label="Brand color" onChange={setColor} />
        <Tool
          label="Save brand color"
          icon="plus"
          onClick={() => save({ colors: [...new Set([color, ...kit.colors])].slice(0, 12) })}
        >
          Save color
        </Tool>
      </div>
      <h4>Brand name</h4>
      <input
        className="ds-input"
        aria-label="Brand name"
        value={kit.brandName}
        onChange={(e) => save({ brandName: e.target.value })}
      />
      <button
        className="ds-primary"
        disabled={!kit.brandName.trim()}
        onClick={() => add(textPreset(kit.brandName, 36, { color: kit.colors[0], name: "Brand name" }))}
      >
        Insert brand name
      </button>
    </>
  );
}

function Uploads({ addFile, uploads, add }) {
  const [url, setUrl] = useState("");
  return (
    <>
      <label
        className="ds-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          addFile(e.dataTransfer.files[0]);
        }}
      >
        <Glyph name="uploads" size={26} />
        Upload or drop an image
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            addFile(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addFile(null, url);
          setUrl("");
        }}
      >
        <input
          className="ds-input"
          required
          type="url"
          pattern="https?://.+"
          aria-label="Image URL"
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button className="ds-secondary ds-fill" type="submit">
          Add from URL
        </button>
      </form>
      <div className="ds-templates">
        {uploads.map((image, i) => (
          <button key={i} onClick={() => add(image)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={image.name} src={image.src} />
          </button>
        ))}
      </div>
    </>
  );
}

export default function StudioLibrary({
  tab,
  design,
  page,
  items,
  select,
  add,
  addFile,
  uploads,
  patch,
  adjust,
  move,
  resize,
  apply,
  insertSlides,
  extend,
  updatePage,
}) {
  const { formatId, width, height } = design;
  const setBackground = (background, backgroundSize = "auto") =>
    updatePage({ background, backgroundSize }, "background");
  switch (tab) {
    case "templates":
      return <Templates {...{ formatId, width, height, apply, insertSlides, extend }} />;
    case "elements":
      return <Elements add={add} />;
    case "text":
      return (
        <>
          <button className="ds-primary" onClick={() => add(textPreset("Your text", 36))}>
            + Add a text box
          </button>
          {styles.map((el, i) => (
            <button
              className="ds-type"
              key={el.text}
              style={{
                ...textStyle(el),
                fontSize: [24, 17, 14, 34, 27, 26, 13][i],
                background: el.bgPill || (el.effect === "neon" ? "#17152a" : "#f5f5fa"),
              }}
              onClick={() => add(el)}
            >
              {el.text}
            </button>
          ))}
        </>
      );
    case "uploads":
      return <Uploads {...{ addFile, uploads, add }} />;
    case "resize":
      return (
        <>
          <p>Resize all pages and fit the artwork without stretching it.</p>
          <CustomSize
            key={width + "x" + height}
            width={width}
            height={height}
            action="Resize design"
            onApply={resize}
          />
          {STUDIO_FORMATS.map((f) => (
            <Tool key={f.id} label={f.label} aria-pressed={formatId === f.id} onClick={() => resize(f)}>
              {f.label}
              <small className="ds-end">
                {f.width} × {f.height}
              </small>
            </Tool>
          ))}
        </>
      );
    case "brand":
      return <Brand {...{ items, add, patch, setBackground }} />;
    case "background":
      return (
        <>
          <div className="ds-row">
            Page color
            <Color label="Page color" value={page.background} onChange={(v) => setBackground(v)} />
          </div>
          <div className="ds-templates">
            {STUDIO_GRADIENTS.map((g) => (
              <button
                key={g.id}
                onClick={() => setBackground(g.css, g.id.startsWith("pattern") ? "24px 24px" : "auto")}
              >
                <div
                  style={{
                    height: 72,
                    backgroundImage: g.css.includes("gradient(") ? g.css : "none",
                    backgroundColor: g.css.startsWith("#") ? g.css : "#fff",
                    backgroundSize: g.id.startsWith("pattern") ? "14px 14px" : "auto",
                  }}
                />
                {g.label}
              </button>
            ))}
          </div>
        </>
      );
    case "layers":
      return (
        <>
          {!page.elements.length && <p>Add text, images or shapes to see them here.</p>}
          {[...page.elements].reverse().map((el) => (
            <div className={"ds-layer " + (items.includes(el) ? "active" : "")} key={el.id}>
              <button
                onClick={(e) =>
                  select(
                    e.shiftKey
                      ? [
                          ...items.filter((i) => i !== el).map((i) => i.id),
                          ...(items.includes(el) ? [] : [el.id]),
                        ]
                      : [el.id],
                  )
                }
              >
                <Glyph name={el.type === "text" ? "text" : el.type === "shape" ? "elements" : "background"} />
                {el.name || el.type}
              </button>
              <Tool
                icon="up"
                label="Bring forward"
                disabled={el.locked || page.elements.at(-1) === el}
                onClick={() => move(el, 1)}
              />
              <Tool
                icon="down"
                label="Send backward"
                disabled={el.locked || page.elements[0] === el}
                onClick={() => move(el, -1)}
              />
              <Tool
                icon={el.visible === false ? "hidden" : "eye"}
                label="Toggle visibility"
                onClick={() => adjust(el, { visible: el.visible === false })}
              />
              <Tool
                icon={el.locked ? "lock" : "unlock"}
                label={el.locked ? "Unlock layer" : "Lock layer"}
                onClick={() => adjust(el, { locked: !el.locked })}
              />
            </div>
          ))}
          {items.length === 1 && (
            <label>
              Layer name
              <input
                className="ds-input"
                value={items[0].name ?? ""}
                onChange={(e) => adjust(items[0], { name: e.target.value }, "name")}
              />
            </label>
          )}
        </>
      );
  }
}
