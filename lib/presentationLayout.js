import { getTemplatesForFormat } from "./studioTemplateLibrary.js";

export const deckThemes = getTemplatesForFormat("slide-16-9")
  .slice(0, 6)
  .map((t) => t.palette);
export const slideCounts = [4, 6, 8, 10];

export function validOptions(options) {
  return (
    slideCounts.includes(options?.count) &&
    deckThemes.some((t) => t.name === options.theme) &&
    typeof options.notes === "boolean"
  );
}

// Layout coordinates are controlled by Studio, never by generated text.
export function presentationPages(outline, options) {
  const p = deckThemes.find((t) => t.name === options.theme);
  const ink = "#172033",
    paper = "#faf9f6";
  const font = ["Editorial", "Forest", "Petal"].includes(p.name) ? "Georgia, serif" : "Arial, sans-serif";
  return [outline, ...outline.slides].map((slide, i) => {
    const cover = i === 0;
    const last = i === outline.slides.length;
    const mode = cover
      ? "cover"
      : last
        ? "closing"
        : i % 3 === 1
          ? "rows"
          : i % 3 === 2
            ? "cards"
            : "split";
    const elements = [];
    const id = "page-" + (i + 1);
    const number = (n) => String(n).padStart(2, "0");
    function add(name, x, y, width, height, props) {
      elements.push({
        id: id + "-" + elements.length,
        name,
        x,
        y,
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        ...props,
      });
    }
    function shape(kind, x, y, w, h, fill, radius = 0) {
      add(kind, x, y, w, h, { type: "shape", shape: kind, fill, borderRadius: radius });
    }
    function text(name, value, x, y, w, h, size, color, weight = 500) {
      // Leave space for word wrapping and wider non-Latin glyphs.
      const units = Array.from(value).reduce(
        (n, c) => n + (/[^\u0000-\u02ff]|[MW@]/u.test(c) ? 1.05 : 0.6),
        0,
      );
      while (size > 18 && Math.ceil((units * size) / (w * 0.86)) * size * 1.18 > h) size--;
      add(name, x, y, w, h, {
        type: "text",
        text: value,
        fontFamily: name === "Title" ? font : "Arial, sans-serif",
        fontSize: size,
        fontWeight: weight,
        color,
        lineHeight: 1.16,
        textAlign: "left",
      });
    }
    const bg = cover || last ? p.bg : mode === "cards" ? ink : paper;
    const fg = cover || last ? p.text : mode === "cards" ? paper : ink;
    if (cover) {
      shape("rect", 72, 72, 92, 10, p.accent);
      text("Title", slide.title, 70, 130, 722, 325, 80, fg, 700);
      text("Subtitle", slide.subtitle, 74, 470, 700, 162, 33, fg);
      shape("circle", 844, 154, 366, 366, p.card);
      shape("flower", 866, 204, 322, 322, p.accent);
      shape("circle", 971, 309, 112, 112, p.bg);
    } else {
      const points = slide.points;
      text("Page", number(i + 1) + " / " + number(options.count), 72, 38, 180, 36, 19, fg, 700);
      shape("rect", 240, 54, 966, 2, fg);
      if (mode === "split") {
        shape("rect", 0, 100, 540, 620, p.bg);
        shape("circle", 66, 156, 54, 54, p.accent);
        text("Title", slide.title, 62, 230, 420, 394, 60, p.text, 700);
        const step = 510 / points.length;
        points.forEach((point, k) => {
          const y = 150 + k * step;
          shape("rect", 590, y, 610, 2, ink);
          text("Point", point, 590, y + 14, 610, step - 26, 33, ink);
        });
      } else {
        text("Title", slide.title, 68, 93, 1144, 168, 62, fg, 700);
        if (mode === "cards") {
          const step = 1156 / points.length;
          points.forEach((point, k) => {
            const x = 70 + k * step;
            shape("rect", x, 288, step - 20, 360, k === 0 ? p.bg : paper, 22);
            text("Index", number(k + 1), x + 26, 312, 100, 65, 42, k === 0 ? p.text : ink, 700);
            text("Point", point, x + 26, 395, step - 72, 222, 31, k === 0 ? p.text : ink);
          });
        } else {
          const step = 378 / points.length;
          points.forEach((point, k) => {
            const y = 283 + k * step;
            shape(last ? "circle" : "rect", 74, y + 26, 49, 49, last ? p.accent : p.bg, 10);
            text("Point", point, 160, y, 1030, step - 15, 34, fg);
          });
        }
      }
    }
    return {
      id,
      name: slide.title,
      background: bg,
      backgroundSize: "auto",
      transition: "fade",
      speakerNotes: options.notes ? slide.notes : "",
      elements,
    };
  });
}
