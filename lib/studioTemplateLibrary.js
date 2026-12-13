import { STUDIO_FORMATS } from "./studioPresets.js";

const PALETTES = [
  ["Ultramarine", "#3037ef", "#ffffff", "#cbf65a", "#171c61", "#97adff"],
  ["Petal", "#ffd2e0", "#511c37", "#ed492c", "#fff7de", "#ff9dbf"],
  ["Sunset", "#ff572f", "#241b19", "#ffe45e", "#341c38", "#ffb199"],
  ["Forest", "#073b30", "#fff8dd", "#e0fb72", "#183923", "#30ad81"],
  ["Editorial", "#fff4df", "#26211d", "#f36e45", "#1d1616", "#f3ccc0"],
  ["Lilac", "#cabaff", "#241149", "#6436ed", "#ffffff", "#a186fe"],
  ["Midnight", "#12152a", "#e6f1ff", "#ab89ff", "#171529", "#3f4672"],
  ["Cherry", "#9d1135", "#fff2e9", "#ffabb4", "#520223", "#ee4259"],
  ["Lagoon", "#a4eeeb", "#053336", "#01665f", "#ffffff", "#48c8d4"],
  ["Lemon", "#f9e854", "#1d1e18", "#26231f", "#ffef68", "#e0be34"],
].map(([name, bg, text, accent, pillText, card]) => ({ name, bg, text, accent, pillText, card }));

export const STUDIO_TEMPLATE_LAYOUTS = ["All", "Hero", "Split", "Bold", "Quote", "Metrics"];

const FORMAT_THEMES = {
  "ig-post": [
    "Product Launch",
    "Daily Tip",
    "Flash Sale",
    "Founder Note",
    "Case Study",
    "Quote Card",
    "Hiring Alert",
    "Feature Drop",
    "Event Invite",
    "Before & After",
  ],
  "ig-story": [
    "Daily Poll",
    "New Drop",
    "Behind Scenes",
    "Live Q&A",
    "Morning Tip",
    "Swipe Up",
    "Weekly Recap",
    "Countdown",
    "Client Win",
    "Promo Story",
  ],
  "yt-thumb": [
    "How To Guide",
    "Top 10 Tips",
    "Honest Review",
    "Beginner Crash",
    "Pro Workflow",
    "Live Breakdown",
    "Mistakes Fixed",
    "Speed Build",
    "VS Showdown",
    "Case Breakdown",
  ],
  "linkedin-banner": [
    "SaaS Founder",
    "Product Designer",
    "Full-Stack Eng",
    "Growth Marketer",
    "Startup Hiring",
    "Consulting Pro",
    "AI Builder",
    "Tech Speaker",
    "Creative Studio",
    "Remote Leader",
  ],
  "slide-16-9": [
    "Pitch Deck",
    "Keynote Opener",
    "Quarterly Review",
    "Product Roadmap",
    "Sales Proposal",
    "Team All-Hands",
    "Brand Strategy",
    "Research Report",
    "Launch Plan",
    "Case Study Deck",
  ],
  poster: [
    "Design Summit",
    "Music Night",
    "Workshop Poster",
    "Art Exhibition",
    "Startup Meetup",
    "Coffee Tasting",
    "Film Screening",
    "Hackathon 2026",
    "Book Club",
    "Launch Party",
  ],
  flyer: [
    "Grand Opening",
    "Special Offer",
    "Community Event",
    "Fitness Bootcamp",
    "Open House",
    "Holiday Sale",
    "Business Expo",
    "Menu Highlight",
    "Coding Camp",
    "Charity Drive",
  ],
  resume: [
    "Software Engineer",
    "Product Manager",
    "UI/UX Designer",
    "Data Analyst",
    "Marketing Lead",
    "Modern Minimal",
    "Executive Bio",
    "Fresh Graduate",
    "Creative Director",
    "Consultant CV",
  ],
  "business-card": [
    "Minimal Ink",
    "Founder Card",
    "Agency Modern",
    "Tech Startup",
    "Architect Clean",
    "Consultant Pro",
    "Studio Bold",
    "Gold Edition",
    "Editorial Cream",
    "Creative Lab",
  ],
};

export function getTemplatesForFormat(formatId) {
  const format = STUDIO_FORMATS.find((f) => f.id === formatId) || STUDIO_FORMATS[4];
  return Array.from({ length: 50 }, (_, i) => {
    const palette = PALETTES[i % 10];
    const theme = FORMAT_THEMES[format.id][i % 10];
    const layout = STUDIO_TEMPLATE_LAYOUTS[1 + Math.floor(i / 10)];
    return {
      id: format.id + "-tpl-" + String(i + 1).padStart(2, "0"),
      formatId: format.id,
      title: theme + " · " + palette.name,
      layout,
      theme,
      palette,
      paletteName: palette.name,
    };
  });
}

export function templateMatches(tpl, query) {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) =>
      (tpl.title + " " + tpl.layout + " " + STUDIO_FORMATS.find((f) => f.id === tpl.formatId).label)
        .toLowerCase()
        .includes(word),
    );
}

// Stable ids make previews deterministic. Inserted pages receive fresh ids in the editor.
export function templatePage(tpl, { width: w, height: h }) {
  const p = tpl.palette;
  const s = Math.min(w, h);
  const portrait = h > w * 1.12;
  const elements = [];
  const add = (name, x, y, width, height, style) =>
    elements.push({
      id: tpl.id + "-" + elements.length,
      name,
      x: Math.round(x),
      y: Math.round(y),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      opacity: 1,
      rotation: 0,
      visible: true,
      locked: false,
      animation: "fade",
      ...style,
    });
  const shape = (kind, x, y, width, height, fill, extra = {}) =>
    add(kind, x, y, width, height, {
      type: "shape",
      shape: kind,
      fill,
      borderRadius: 0,
      ...extra,
    });
  const art = (kind, cx, cy, d, fill, extra) => shape(kind, cx - d / 2, cy - d / 2, d, d, fill, extra);
  const text = (name, value, x, y, width, height, size, extra = {}) => {
    const longest = Math.max(...value.split("\n").map((line) => line.length));
    add(name, x, y, width, height, {
      type: "text",
      text: value,
      fontSize: Math.max(
        1,
        Math.floor(
          Math.min(
            size,
            width / (longest * 0.68),
            height / (value.split("\n").length * (extra.lineHeight || 1.02)),
          ),
        ),
      ),
      fontWeight: 700,
      fontFamily: "Arial, sans-serif",
      color: p.text,
      textAlign: "left",
      lineHeight: 1.02,
      animation: "rise",
      ...extra,
    });
  };
  const label = (value, x, y, width, align = "left") =>
    text("Label", value, x * w, y * h, width * w, 0.06 * h, 0.025 * s, {
      textAlign: align,
      letterSpacing: s * 0.002,
    });
  const words = tpl.theme.split(" ");
  const headline = words.length === 1 ? tpl.theme : words.slice(0, -1).join(" ") + "\n" + words.at(-1);
  const serif = ["Petal", "Forest", "Editorial", "Cherry"].includes(p.name);
  const display = {
    fontFamily: serif ? "Georgia, serif" : "Arial, sans-serif",
    fontWeight: serif ? 400 : 800,
    letterSpacing: -s * 0.005,
  };
  const number = tpl.id.slice(-2);
  const year = "2026";
  if (tpl.formatId === "resume" && ["Hero", "Split", "Bold"].includes(tpl.layout)) {
    const split = tpl.layout === "Split";
    const bold = tpl.layout === "Bold";
    const heading = bold ? p.accent : p.bg;
    const ink = bold ? p.pillText : p.text;
    shape("rect", 0, 0, w, h, "#fff");
    shape("rect", 0, 0, w, h * 0.23, heading);
    if (split) shape("rect", 0, h * 0.23, w * 0.3, h * 0.77, "#f0f1f5");
    text("Name", bold ? "ALEX MORGAN" : "Alex Morgan", w * 0.075, h * 0.04, w * 0.75, h * 0.09, s * 0.087, {
      ...display,
      color: ink,
    });
    text("Role", tpl.theme, w * 0.08, h * 0.14, w * 0.53, h * 0.04, s * 0.033, {
      color: ink,
      fontWeight: 400,
    });
    art(bold ? "burst" : "spark", w * 0.855, h * 0.115, w * 0.15, bold ? p.bg : p.accent);
    const resumeLine = (name, value, x, y, width, height, size, heavy = false) => {
      text(name, value, x * w, y * h, width * w, height * h, size * s, {
        fontWeight: heavy ? 700 : 400,
        color: heavy ? "#171829" : "#454759",
        lineHeight: 1.4,
      });
    };
    const section = (name, value, y) => {
      shape("rect", w * 0.075, h * y, w * 0.85, 1.5, "#d8dae2");
      resumeLine(name, name.toUpperCase(), 0.075, y + 0.022, 0.21, 0.03, 0.021, true);
      resumeLine(name + " details", value, 0.34, y + 0.018, 0.59, 0.047, 0.022);
    };
    section("Contact", "alex@example.com   /   +1 202 555 0143\nBrooklyn, NY", 0.266);
    section("Experience", "North Studio    /    2023 – Present", 0.374);
    resumeLine(
      "Responsibilities",
      "Led a team of four on client projects from\ninitial research through final delivery.",
      0.34,
      0.452,
      0.59,
      0.075,
      0.022,
    );
    resumeLine("Previous role", "Atlas Works    /    2020 – 2023", 0.34, 0.55, 0.59, 0.035, 0.024, true);
    resumeLine(
      "Previous responsibilities",
      "Developed a shared library of project briefs\nand cut onboarding time by two weeks.",
      0.34,
      0.593,
      0.59,
      0.07,
      0.022,
    );
    section("Education", "State University\nBachelor of Arts    /    2020", 0.708);
    section("Skills", "Research, project planning, facilitation,\nprototyping and data analysis", 0.83);
  } else if (tpl.formatId === "business-card" && ["Hero", "Split", "Bold"].includes(tpl.layout)) {
    const right = tpl.layout === "Split";
    if (right) shape("rect", w * 0.6, 0, w * 0.4, h, p.card);
    art(tpl.layout === "Bold" ? "burst" : "flower", w * 0.8, h * 0.5, w * 0.33, p.accent);
    art("spark", w * 0.8, h * 0.5, w * 0.2, p.pillText);
    text("Name", "Alex Morgan", 0.07 * w, 0.16 * h, 0.5 * w, 0.19 * h, 0.113 * s, display);
    label("CREATIVE DIRECTOR", 0.075, 0.356, 0.39);
    shape("rect", w * 0.075, h * 0.53, w * 0.12, h * 0.007, p.text);
    text(
      "Contact",
      "alex@example.com\n+1 202 555 0143\nalex.example.com",
      0.075 * w,
      0.61 * h,
      0.45 * w,
      0.25 * h,
      0.042 * s,
      { fontWeight: 400, lineHeight: 1.35 },
    );
  } else if (tpl.layout === "Hero") {
    const d = Math.min(w * 0.46, h * 0.82);
    const cx = portrait ? w * 0.5 : w * 0.746,
      cy = portrait ? h * 0.68 : h * 0.5;
    art("flower", cx, cy, d, p.accent, { rotation: 12, animation: "pop" });
    art("circle", cx, cy, d * 0.36, p.pillText);
    art("spark", cx, cy, d * 0.24, p.accent);
    label("STUDIO   /   " + year, 0.065, 0.065, 0.46);
    label("VOL. " + number, 0.72, 0.065, 0.21, "right");
    text(
      "Headline",
      headline,
      w * 0.06,
      h * (portrait ? 0.14 : 0.22),
      w * (portrait ? 0.88 : 0.47),
      h * (portrait ? 0.28 : 0.54),
      s * 0.163,
      display,
    );
    shape("rect", w * 0.065, h * 0.865, w * 0.16, s * 0.006, p.text);
    label("EDITION " + number, 0.065, 0.88, 0.38);
  } else if (tpl.layout === "Split") {
    const x = portrait ? 0 : w * 0.53,
      y = portrait ? h * 0.5 : 0;
    shape("rect", x, y, w - x, h - y, p.card);
    const d = Math.min(w - x, h - y) * 0.78,
      cx = (w + x) / 2,
      cy = (h + y) / 2;
    art("arch", cx, cy, d, p.accent);
    art("circle", cx, cy - d * 0.13, d * 0.48, p.pillText);
    art("spark", cx + d * 0.2, cy - d * 0.28, d * 0.33, p.text);
    for (let i = 0; i < 5; i++) shape("rect", cx - d * 0.5, cy + d * (0.18 + 0.06 * i), d, s * 0.012, p.card);
    label("№ " + number + "     /     SELECTED WORK", 0.06, 0.07, 0.44);
    text(
      "Headline",
      headline,
      0.06 * w,
      (portrait ? 0.15 : 0.2) * h,
      (portrait ? 0.88 : 0.44) * w,
      (portrait ? 0.21 : 0.56) * h,
      s * 0.146,
      display,
    );
    label("COLLECTION     →", 0.06, portrait ? 0.38 : 0.84, 0.4);
  } else if (tpl.layout === "Bold") {
    art("burst", w * 0.85, h * 0.18, s * 0.32, p.accent, { rotation: 9 });
    art("circle", w * 0.85, h * 0.18, s * 0.1, p.pillText);
    label("THE " + year + " SERIES", 0.06, 0.07, 0.42);
    text("Headline", headline.toUpperCase(), 0.05 * w, 0.34 * h, 0.9 * w, 0.46 * h, s * 0.212, {
      fontWeight: 900,
      letterSpacing: -s * 0.006,
      lineHeight: 0.94,
    });
    shape("rect", w * 0.06, h * 0.835, w * 0.88, s * 0.006, p.text);
    label("FEATURED", 0.06, 0.86, 0.36);
    label("Nº " + number, 0.74, 0.86, 0.2, "right");
  } else if (tpl.layout === "Quote") {
    art("flower", w * 0.05, h * 0.04, s * 0.55, p.card);
    art("flower", w * 0.95, h * 0.96, s * 0.55, p.card);
    text("Quote mark", "“", 0, h * 0.14, w, 0.2 * h, 0.25 * s, {
      fontFamily: "Georgia, serif",
      textAlign: "center",
      color: p.accent,
    });
    const quotes = [
      "Great ideas need\nroom to grow.",
      "Make time for\ncuriosity.",
      "Start small.\nKeep going.",
      "Good work takes\ngood company.",
      "Clarity comes\nfrom practice.",
      "Leave a little\nroom for play.",
      "Ask better\nquestions.",
      "Make it with\npurpose.",
      "Small changes\nadd up.",
      "A new direction\nstarts here.",
    ];
    text("Quote", quotes[Number(number) % 10], 0.08 * w, 0.32 * h, 0.84 * w, 0.34 * h, 0.132 * s, {
      fontFamily: "Georgia, serif",
      fontStyle: "italic",
      fontWeight: 400,
      textAlign: "center",
    });
    label(tpl.theme.toUpperCase(), 0.2, 0.72, 0.6, "center");
  } else {
    label("IN NUMBERS    /    " + year, 0.06, 0.07, 0.66);
    text("Heading", tpl.theme, 0.06 * w, 0.16 * h, 0.84 * w, 0.18 * h, 0.114 * s, display);
    ["84%", "2.5×", "50K"].forEach((value, i) => {
      const x = w * (0.06 + i * 0.3),
        y = h * 0.44,
        bw = w * 0.28,
        bh = h * 0.43;
      shape("rect", x, y, bw, bh, i === 1 ? p.accent : p.card, { borderRadius: s * 0.025 });
      const color = i === 1 ? p.pillText : p.text;
      text("Metric", value, x, y + bh * 0.1, bw, bh * 0.56, s * 0.112, { color, textAlign: "center" });
      text("Caption", ["Retention", "Growth", "Reach"][i], x, y + bh * 0.62, bw, bh * 0.2, s * 0.034, {
        color,
        textAlign: "center",
        fontWeight: 400,
      });
    });
  }
  return {
    id: tpl.id,
    name: "",
    background: p.bg,
    backgroundSize: "auto",
    transition: "fade",
    speakerNotes: "",
    elements,
  };
}

export function buildPageFromTemplate(formatId, templateId) {
  const templates = getTemplatesForFormat(formatId);
  return templatePage(
    templates.find((t) => t.id === templateId) || templates[0],
    STUDIO_FORMATS.find((f) => f.id === formatId) || STUDIO_FORMATS[4],
  );
}
