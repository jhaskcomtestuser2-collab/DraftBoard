import { STUDIO_FORMATS } from "./studioPresets";

const PALETTES = [
  { id: "cobalt", name: "Cobalt", bg: "linear-gradient(135deg,#2f55ff 0%,#4f46e5 100%)", card: "rgba(255,255,255,0.14)", text: "#ffffff", muted: "#dbeafe", accent: "#f59e0b", pillText: "#141413" },
  { id: "obsidian", name: "Obsidian", bg: "#141413", card: "#222220", text: "#faf9f6", muted: "#a8a29e", accent: "#f59e0b", pillText: "#141413" },
  { id: "sunset", name: "Sunset", bg: "linear-gradient(135deg,#f97316 0%,#ec4899 100%)", card: "rgba(255,255,255,0.18)", text: "#ffffff", muted: "#ffedd5", accent: "#ffffff", pillText: "#141413" },
  { id: "emerald", name: "Emerald", bg: "linear-gradient(135deg,#059669 0%,#10b981 100%)", card: "rgba(255,255,255,0.16)", text: "#ffffff", muted: "#d1fae5", accent: "#fef3c7", pillText: "#064e3b" },
  { id: "cream", name: "Editorial", bg: "#faf9f6", card: "#ffffff", text: "#141413", muted: "#57534e", accent: "#2f55ff", pillText: "#ffffff" },
  { id: "violet", name: "Violet", bg: "linear-gradient(135deg,#4f46e5 0%,#9333ea 100%)", card: "rgba(255,255,255,0.15)", text: "#ffffff", muted: "#ede9fe", accent: "#34d399", pillText: "#064e3b" },
  { id: "slate", name: "Slate", bg: "linear-gradient(135deg,#0f172a 0%,#334155 100%)", card: "rgba(255,255,255,0.09)", text: "#f8fafc", muted: "#cbd5e1", accent: "#38bdf8", pillText: "#0f172a" },
  { id: "crimson", name: "Crimson", bg: "linear-gradient(135deg,#be123c 0%,#e11d48 100%)", card: "rgba(255,255,255,0.16)", text: "#ffffff", muted: "#ffe4e6", accent: "#fde047", pillText: "#141413" },
  { id: "cyan", name: "Arctic", bg: "linear-gradient(135deg,#0284c7 0%,#06b6d4 100%)", card: "rgba(255,255,255,0.18)", text: "#ffffff", muted: "#e0f2fe", accent: "#141413", pillText: "#ffffff" },
  { id: "sand", name: "Sand", bg: "#f5efe6", card: "#ffffff", text: "#1c1917", muted: "#78716c", accent: "#b45309", pillText: "#ffffff" },
];

export const STUDIO_TEMPLATE_LAYOUTS = ["All", "Hero", "Split", "Bold", "Quote", "Metrics"];

const FORMAT_THEMES = {
  "ig-post": [
    "Product Launch", "Daily Tip", "Flash Sale", "Founder Note", "Case Study",
    "Quote Card", "Hiring Alert", "Feature Drop", "Event Invite", "Before & After",
  ],
  "ig-story": [
    "Daily Poll", "New Drop", "Behind Scenes", "Live Q&A", "Morning Tip",
    "Swipe Up", "Weekly Recap", "Countdown", "Client Win", "Promo Story",
  ],
  "yt-thumb": [
    "How To Guide", "Top 10 Tips", "Honest Review", "Beginner Crash", "Pro Workflow",
    "Live Breakdown", "Mistakes Fixed", "Speed Build", "VS Showdown", "Case Breakdown",
  ],
  "linkedin-banner": [
    "SaaS Founder", "Product Designer", "Full-Stack Eng", "Growth Marketer", "Startup Hiring",
    "Consulting Pro", "AI Builder", "Tech Speaker", "Creative Studio", "Remote Leader",
  ],
  "slide-16-9": [
    "Pitch Deck", "Keynote Opener", "Quarterly Review", "Product Roadmap", "Sales Proposal",
    "Team All-Hands", "Brand Strategy", "Research Report", "Launch Plan", "Case Study Deck",
  ],
  poster: [
    "Design Summit", "Music Night", "Workshop Poster", "Art Exhibition", "Startup Meetup",
    "Coffee Tasting", "Film Screening", "Hackathon 2026", "Book Club", "Launch Party",
  ],
  flyer: [
    "Grand Opening", "Special Offer", "Community Event", "Fitness Bootcamp", "Open House",
    "Holiday Sale", "Business Expo", "Menu Highlight", "Coding Camp", "Charity Drive",
  ],
  resume: [
    "Software Engineer", "Product Manager", "UI/UX Designer", "Data Analyst", "Marketing Lead",
    "Modern Minimal", "Executive Bio", "Fresh Graduate", "Creative Director", "Consultant CV",
  ],
  "business-card": [
    "Minimal Ink", "Founder Card", "Agency Modern", "Tech Startup", "Architect Clean",
    "Consultant Pro", "Studio Bold", "Gold Edition", "Editorial Cream", "Creative Lab",
  ],
};

function makeId(prefix = "el") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getTemplatesForFormat(formatId) {
  const format = STUDIO_FORMATS.find((f) => f.id === formatId) || STUDIO_FORMATS[0];
  const themes = FORMAT_THEMES[format.id] || FORMAT_THEMES["slide-16-9"];
  const layouts = ["Hero", "Split", "Bold", "Quote", "Metrics"];

  const templates = [];
  for (let i = 0; i < 50; i += 1) {
    const palette = PALETTES[i % PALETTES.length];
    const layout = layouts[Math.floor(i / 10) % layouts.length];
    const theme = themes[i % themes.length];
    const number = String(i + 1).padStart(2, "0");

    templates.push({
      id: `${format.id}-tpl-${number}`,
      formatId: format.id,
      title: `${theme} · ${palette.name}`,
      layout,
      paletteName: palette.name,
      previewBg: palette.bg,
      previewText: palette.text,
      previewAccent: palette.accent,
      previewTag: layout.toUpperCase(),
      theme,
      palette,
    });
  }
  return templates;
}

export function buildPageFromTemplate(formatId, templateId) {
  const format = STUDIO_FORMATS.find((f) => f.id === formatId) || STUDIO_FORMATS[0];
  const list = getTemplatesForFormat(format.id);
  const tpl = list.find((t) => t.id === templateId) || list[0];
  const p = tpl.palette;
  const w = format.width;
  const h = format.height;
  const cx = Math.round(w / 2);
  const cy = Math.round(h / 2);
  const base = Math.min(w, h);
  const titleSize = Math.max(26, Math.round(base * (tpl.layout === "Bold" ? 0.11 : 0.082)));
  const subSize = Math.max(15, Math.round(titleSize * 0.36));

  let elements = [];

  if (tpl.layout === "Hero") {
    elements = [
      { id: makeId(), name: "Backdrop Card", type: "shape", shape: "rect", x: Math.round(w * 0.07), y: Math.round(h * 0.1), width: Math.round(w * 0.86), height: Math.round(h * 0.8), fill: p.card, stroke: "transparent", strokeWidth: 0, borderRadius: 28, opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
      { id: makeId(), name: "Tag Pill", type: "text", text: format.label.toUpperCase(), x: cx - 120, y: Math.round(h * 0.2), width: 240, height: 42, fontSize: Math.max(13, Math.round(base * 0.022)), fontWeight: 700, color: p.pillText, textAlign: "center", letterSpacing: 1.5, lineHeight: 1.1, effect: "none", bgPill: p.accent, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
      { id: makeId(), name: "Headline", type: "text", text: tpl.theme, x: Math.round(w * 0.12), y: cy - Math.round(titleSize * 0.9), width: Math.round(w * 0.76), height: Math.round(titleSize * 1.6), fontSize: titleSize, fontWeight: 800, color: p.text, textAlign: "center", letterSpacing: -1.5, lineHeight: 1.08, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      { id: makeId(), name: "Subtitle", type: "text", text: `${tpl.paletteName} edition · Ready to customize in Design Studio`, x: Math.round(w * 0.16), y: cy + Math.round(titleSize * 0.75), width: Math.round(w * 0.68), height: Math.round(subSize * 3), fontSize: subSize, fontWeight: 400, color: p.muted, textAlign: "center", letterSpacing: 0, lineHeight: 1.4, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
    ];
  } else if (tpl.layout === "Split") {
    elements = [
      { id: makeId(), name: "Right Accent Block", type: "shape", shape: "rect", x: Math.round(w * 0.56), y: 0, width: Math.round(w * 0.44), height: h, fill: p.card, stroke: "transparent", strokeWidth: 0, borderRadius: 0, opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
      { id: makeId(), name: "Accent Orb", type: "shape", shape: "circle", x: Math.round(w * 0.66), y: cy - Math.round(base * 0.2), width: Math.round(base * 0.4), height: Math.round(base * 0.4), fill: p.accent, stroke: "transparent", strokeWidth: 0, borderRadius: 999, opacity: 0.9, rotation: 0, visible: true, locked: false, animation: "pop" },
      { id: makeId(), name: "Headline", type: "text", text: tpl.theme, x: Math.round(w * 0.08), y: cy - Math.round(titleSize * 1.1), width: Math.round(w * 0.44), height: Math.round(titleSize * 2.2), fontSize: Math.round(titleSize * 0.92), fontWeight: 800, color: p.text, textAlign: "left", letterSpacing: -1.5, lineHeight: 1.05, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      { id: makeId(), name: "Accent Bar", type: "shape", shape: "rect", x: Math.round(w * 0.08), y: cy + Math.round(titleSize * 1.05), width: 120, height: 10, fill: p.accent, stroke: "transparent", strokeWidth: 0, borderRadius: 99, opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
    ];
  } else if (tpl.layout === "Bold") {
    elements = [
      { id: makeId(), name: "Top Pill", type: "text", text: "FEATURED", x: Math.round(w * 0.08), y: Math.round(h * 0.14), width: 180, height: 44, fontSize: Math.max(13, Math.round(base * 0.022)), fontWeight: 800, color: p.pillText, textAlign: "center", letterSpacing: 2, lineHeight: 1.1, effect: "none", bgPill: p.accent, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
      { id: makeId(), name: "Bold Headline", type: "text", text: tpl.theme.toUpperCase(), x: Math.round(w * 0.08), y: cy - Math.round(titleSize * 0.9), width: Math.round(w * 0.84), height: Math.round(titleSize * 2), fontSize: titleSize, fontWeight: 900, color: p.text, textAlign: "left", letterSpacing: -2, lineHeight: 0.98, effect: "shadow", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      { id: makeId(), name: "Sub Caption", type: "text", text: format.label, x: Math.round(w * 0.08), y: Math.round(h * 0.8), width: Math.round(w * 0.6), height: 44, fontSize: subSize, fontWeight: 600, color: p.muted, textAlign: "left", letterSpacing: 0.5, lineHeight: 1.2, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
    ];
  } else if (tpl.layout === "Quote") {
    elements = [
      { id: makeId(), name: "Quote Glyph", type: "text", text: "“", x: cx - 50, y: Math.round(h * 0.12), width: 100, height: 90, fontSize: Math.round(base * 0.16), fontWeight: 700, color: p.accent, textAlign: "center", letterSpacing: 0, lineHeight: 1, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
      { id: makeId(), name: "Quote Text", type: "text", text: `${tpl.theme}: clarity makes great ideas unforgettable.`, x: Math.round(w * 0.12), y: cy - Math.round(titleSize * 0.9), width: Math.round(w * 0.76), height: Math.round(titleSize * 2.2), fontSize: Math.round(titleSize * 0.78), fontWeight: 600, color: p.text, textAlign: "center", letterSpacing: -0.5, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      { id: makeId(), name: "Attribution", type: "text", text: "DRAFTBOARD STUDIO", x: cx - 150, y: Math.round(h * 0.76), width: 300, height: 40, fontSize: Math.max(13, Math.round(base * 0.022)), fontWeight: 700, color: p.muted, textAlign: "center", letterSpacing: 2, lineHeight: 1.2, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
    ];
  } else {
    // Metrics
    elements = [
      { id: makeId(), name: "Heading", type: "text", text: tpl.theme, x: Math.round(w * 0.08), y: Math.round(h * 0.14), width: Math.round(w * 0.84), height: Math.round(titleSize * 1.1), fontSize: Math.round(titleSize * 0.72), fontWeight: 700, color: p.text, textAlign: "left", letterSpacing: -1, lineHeight: 1.1, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "fade" },
      { id: makeId(), name: "Stat Card 1", type: "shape", shape: "rect", x: Math.round(w * 0.08), y: Math.round(h * 0.42), width: Math.round(w * 0.25), height: Math.round(h * 0.34), fill: p.card, stroke: "transparent", strokeWidth: 0, borderRadius: 20, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
      { id: makeId(), name: "Stat Card 2", type: "shape", shape: "rect", x: Math.round(w * 0.375), y: Math.round(h * 0.42), width: Math.round(w * 0.25), height: Math.round(h * 0.34), fill: p.accent, stroke: "transparent", strokeWidth: 0, borderRadius: 20, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
      { id: makeId(), name: "Stat Card 3", type: "shape", shape: "rect", x: Math.round(w * 0.67), y: Math.round(h * 0.42), width: Math.round(w * 0.25), height: Math.round(h * 0.34), fill: p.card, stroke: "transparent", strokeWidth: 0, borderRadius: 20, opacity: 1, rotation: 0, visible: true, locked: false, animation: "pop" },
      { id: makeId(), name: "Metric 1", type: "text", text: "84+\nTemplates", x: Math.round(w * 0.08), y: Math.round(h * 0.47), width: Math.round(w * 0.25), height: Math.round(h * 0.24), fontSize: Math.max(18, Math.round(base * 0.05)), fontWeight: 700, color: p.text, textAlign: "center", letterSpacing: -0.5, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      { id: makeId(), name: "Metric 2", type: "text", text: "50\nDesigns", x: Math.round(w * 0.375), y: Math.round(h * 0.47), width: Math.round(w * 0.25), height: Math.round(h * 0.24), fontSize: Math.max(18, Math.round(base * 0.05)), fontWeight: 800, color: p.pillText, textAlign: "center", letterSpacing: -0.5, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
      { id: makeId(), name: "Metric 3", type: "text", text: "100%\nEditable", x: Math.round(w * 0.67), y: Math.round(h * 0.47), width: Math.round(w * 0.25), height: Math.round(h * 0.24), fontSize: Math.max(18, Math.round(base * 0.05)), fontWeight: 700, color: p.text, textAlign: "center", letterSpacing: -0.5, lineHeight: 1.25, effect: "none", bgPill: "transparent", opacity: 1, rotation: 0, visible: true, locked: false, animation: "rise" },
    ];
  }

  return {
    id: makeId("pg"),
    name: "Page 1",
    background: p.bg,
    backgroundSize: "auto",
    transition: "fade",
    speakerNotes: "",
    elements,
  };
}
