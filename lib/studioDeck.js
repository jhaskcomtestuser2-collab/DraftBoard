import { getTemplatesForFormat, templatePage } from "./studioTemplateLibrary.js";
import { createStarterPage, STUDIO_FORMATS } from "./studioPresets.js";

export const DECK_FORMAT = "slide-16-9";
const format = STUDIO_FORMATS.find((f) => f.id === DECK_FORMAT);
const templates = getTemplatesForFormat(DECK_FORMAT);

export function deckTemplate(id, background) {
  return (
    templates.find((t) => t.id === id) || templates.find((t) => t.palette.bg === background) || templates[0]
  );
}

// Each presentation has a shared palette and editable layers, including its chart and timeline.
export function buildDeck(tpl = templates[0]) {
  const p = tpl.palette;
  const dark = "#18182a",
    paper = "#faf9f6";
  const serif = ["Petal", "Forest", "Editorial", "Cherry"].includes(p.name);
  const display = {
    fontFamily: serif ? "Georgia, serif" : "Arial, sans-serif",
    fontWeight: serif ? 400 : 750,
    letterSpacing: -2,
  };
  const cover = { ...templatePage(tpl, format), name: "Cover", templateId: tpl.id };
  const pages = [cover];
  let slide;
  function start(name, background, notes) {
    const number = pages.length + 1;
    slide = {
      id: tpl.id + "-slide-" + number,
      name,
      background,
      backgroundSize: "auto",
      transition: "fade",
      speakerNotes: notes,
      elements: [],
      templateId: tpl.id,
    };
    pages.push(slide);
  }
  function add(name, x, y, width, height, props) {
    slide.elements.push({
      id: slide.id + "-" + slide.elements.length,
      name,
      x,
      y,
      width,
      height,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      animation: "fade",
      ...props,
    });
  }
  function text(name, str, x, y, w, h, fontSize, color, extra = {}) {
    add(name, x, y, w, h, {
      type: "text",
      text: str,
      fontFamily: "Arial, sans-serif",
      fontSize,
      fontWeight: 400,
      lineHeight: 1.14,
      color,
      textAlign: "left",
      animation: "rise",
      ...extra,
    });
  }
  function shape(kind, x, y, w, h, fill, extra = {}) {
    add(kind, x, y, w, h, { type: "shape", shape: kind, fill, borderRadius: 0, ...extra });
  }
  const label = (name, str, x, y, w, color) =>
    text(name, str, x, y, w, 32, 17, color, { fontWeight: 700, letterSpacing: 1 });
  const top = (color) => {
    label("Section", slide.name.toUpperCase(), 74, 46, 650, color);
    text("Deck title", tpl.theme.toUpperCase(), 840, 46, 366, 32, 17, color, {
      textAlign: "right",
      fontWeight: 700,
      letterSpacing: 1,
    });
    shape("rect", 74, 96, 1132, 2, color, { opacity: 0.32 });
  };
  const heading = (title, color) => text("Headline", title, 70, 119, 1150, 98, 72, color, display);

  start("Agenda", paper, "Introduce the three questions that will guide the discussion.");
  shape("rect", 0, 0, 510, 720, p.bg);
  label("Section", "AGENDA", 64, 54, 340, p.text);
  text("Headline", "Today’s\noutline", 60, 135, 420, 220, 92, p.text, display);
  shape("flower", 60, 425, 220, 220, p.accent);
  shape("circle", 126, 491, 88, 88, p.pillText);
  ["The challenge", "Our approach", "Results and next steps"].forEach((line, i) => {
    const y = 105 + i * 170;
    shape("rect", 570, y + 131, 630, 2, dark, { opacity: 0.16 });
    label("Number", "0" + (i + 1), 572, y + 48, 58, dark);
    text("Topic", line, 641, y + 14, 558, 100, 41, dark, { fontWeight: 600, letterSpacing: -1 });
  });

  start("The challenge", dark, "Replace the sample story with a specific problem your audience faces.");
  top(paper);
  text("Headline", "Where do\nideas stall?", 68, 156, 705, 254, 104, paper, display);
  text(
    "Context",
    "A team shares the first draft in chat.\nFeedback lands in three different tools.\nBy Friday, nobody knows which file to use.",
    74,
    458,
    720,
    146,
    30,
    paper,
    { lineHeight: 1.4 },
  );
  [0, 1, 2].forEach((i) => {
    shape("rect", 861 - i * 43, 161 + i * 60, 308, 337, [p.card, p.accent, p.bg][i], {
      rotation: 14 - i * 12,
      borderRadius: 20,
    });
  });
  text("Question", "?", 821, 293, 220, 280, 242, p.text, {
    fontWeight: 800,
    textAlign: "center",
    rotation: -10,
  });

  start("Our approach", p.bg, "Describe how the three steps work together.");
  top(p.text);
  heading("One place to review work", p.text);
  const steps = [
    ["Brief", "Start with one question\nand a clear deadline.", "spark"],
    ["Review", "Pin comments to the\nexact part of the draft.", "burst"],
    ["Approve", "Choose a final version\nand share one link.", "arch"],
  ];
  steps.forEach(([title, body, kind], i) => {
    const x = 74 + i * 383,
      bg = [paper, p.accent, dark][i],
      ink = [dark, p.pillText, paper][i];
    shape("rect", x, 261, 362, 382, bg, { borderRadius: 22 });
    shape(kind, x + 28, 291, 92, 92, ink);
    text("Step", title, x + 26, 415, 311, 75, 46, ink, { fontWeight: 700, letterSpacing: -1 });
    text("Explanation", body, x + 28, 500, 308, 100, 24, ink, { lineHeight: 1.35 });
  });

  start(
    "Results",
    paper,
    "These values are illustrative. Replace them with your own measurements before presenting.",
  );
  top(dark);
  heading("Faster approvals", dark);
  text("Key figure", "2×", 60, 236, 425, 215, 196, dark, { fontWeight: 800, letterSpacing: -9 });
  text("Key takeaway", "as many approvals\nper week by April", 74, 470, 425, 115, 39, dark, {
    lineHeight: 1.2,
  });
  shape("rect", 540, 158, 666, 460, p.bg, { borderRadius: 22 });
  label("Chart title", "WEEKLY APPROVALS", 584, 194, 500, p.text);
  [12, 16, 19, 24].forEach((value, i) => {
    const h = value * 10,
      x = 602 + i * 144;
    shape("rect", x, 534 - h, 110, h, i === 3 ? p.accent : p.text, { borderRadius: 8 });
    text("Value", String(value), x, 487 - h, 110, 40, 27, p.text, { fontWeight: 700, textAlign: "center" });
    text("Month", ["Jan", "Feb", "Mar", "Apr"][i], x, 545, 110, 40, 20, p.text, { textAlign: "center" });
  });
  label("Source", "ILLUSTRATIVE DATA", 74, 633, 530, dark);

  start("Roadmap", p.accent, "Agree on the milestones and who will own each one.");
  top(p.pillText);
  heading("The next 90 days", p.pillText);
  shape("rect", 93, 355, 1080, 4, p.pillText);
  ["Pilot", "Refine", "Launch"].forEach((line, i) => {
    const x = 74 + i * 390;
    label("Timing", ["DAYS 01 – 30", "DAYS 31 – 60", "DAYS 61 – 90"][i], x, 273, 310, p.pillText);
    shape("circle", x, 334, 46, 46, p.pillText);
    shape("circle", x + 13, 347, 20, 20, p.accent);
    text("Milestone", line, x, 412, 337, 67, 50, p.pillText, { fontWeight: 700, letterSpacing: -1 });
    text(
      "Description",
      [
        "Invite three teams to test\nthe review process.",
        "Fix the steps where\nreviewers lose time.",
        "Open the workspace to\nthe rest of the company.",
      ][i],
      x,
      498,
      355,
      96,
      25,
      p.pillText,
      { lineHeight: 1.3 },
    );
  });
  shape("spark", 1032, 140, 124, 124, p.pillText);

  start("Team", paper, "Introduce each person and the part of the project they own.");
  top(dark);
  text("Headline", "Meet the\nteam", 69, 174, 530, 225, 94, dark, display);
  text(
    "Description",
    "Three people will guide the pilot\nfrom first draft to launch.",
    74,
    457,
    525,
    110,
    28,
    dark,
    { lineHeight: 1.35 },
  );
  [
    ["AM", "Alex Morgan", "Product lead"],
    ["JR", "Jamie Ross", "Design lead"],
    ["SK", "Sam Kim", "Engineering lead"],
  ].forEach(([initials, name, role], i) => {
    const y = 151 + i * 167;
    shape("circle", 638, y, 124, 124, [p.bg, p.accent, dark][i]);
    text("Initials", initials, 640, y, 120, 124, 39, [p.text, p.pillText, paper][i], {
      fontWeight: 700,
      textAlign: "center",
    });
    text("Name", name, 802, y + 10, 396, 56, 36, dark, { fontWeight: 700 });
    text("Role", role, 803, y + 69, 380, 38, 24, dark);
  });

  start("Next steps", p.bg, "Close with one clear invitation. Replace the sample email before presenting.");
  shape("flower", -206, -180, 590, 590, p.card);
  shape("flower", 895, 318, 635, 635, p.card);
  shape("spark", 582, 91, 116, 116, p.accent);
  text("Headline", "Join the pilot", 80, 241, 1120, 157, 120, p.text, { ...display, textAlign: "center" });
  text("Invitation", "Bring a draft you want to review with your team.", 150, 405, 980, 68, 33, p.text, {
    textAlign: "center",
  });
  text("Email", "hello@example.com", 434, 518, 412, 76, 27, p.pillText, {
    textAlign: "center",
    fontWeight: 700,
    bgPill: p.accent,
  });
  return pages;
}

export function initialPages(formatId, templateId, blank = false) {
  if (blank || formatId === "custom") return [createStarterPage()];
  if (formatId === DECK_FORMAT) return buildDeck(deckTemplate(templateId));
  const tpl = getTemplatesForFormat(formatId).find((t) => t.id === templateId);
  return tpl
    ? [
        templatePage(
          tpl,
          STUDIO_FORMATS.find((f) => f.id === formatId),
        ),
      ]
    : [createStarterPage()];
}

// Older presentation templates stored the cover as the entire project. Only
// expand recognized covers. An edited deck reduced to one slide stays that way.
export function expandLegacyDeck(design) {
  const first = design.pages?.[0];
  if (
    design.formatId !== DECK_FORMAT ||
    design.pages?.length !== 1 ||
    first.templateId ||
    first.deckVersion ||
    first.blank
  )
    return null;
  const tpl =
    templates.find((t) => t.id === first.id) ||
    templates.find((t) => t.title === design.title && first.id?.startsWith("pg_"));
  if (!tpl) return null;
  const cover = { ...first, deckVersion: 1, templateId: tpl.id };
  return { cover, pages: [cover, ...buildDeck(tpl).slice(1)] };
}
