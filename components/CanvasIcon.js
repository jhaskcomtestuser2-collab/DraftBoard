import paths from "../lib/canvasIconPaths.json";
import { CANVAS_ELEMENTS } from "../lib/canvasElements";

// Lucide 0.468.0, see lib/canvasIconPaths.LICENSE.txt. Only bundled paths
// are used for both the inline icons and the standalone SVG export.
const cards = new Map(CANVAS_ELEMENTS.filter((el) => el.icon).map((el) => [el.id, el]));
const byLabel = new Map([...cards.values()].map((card) => [card.name, card]));

// Older icon cards stored a glyph and the default label on separate lines.
// Resolve them for display and export without rewriting the saved text.
export function cardContent(obj) {
  if (obj.iconId || obj.type !== "rect" || obj.borderRadius !== 14 || !obj.text?.includes("\n")) {
    return obj;
  }
  const [glyph, label, ...rest] = obj.text.split("\n");
  if (
    rest.length ||
    !/^(?:\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|[⑂⑃])$/u.test(glyph)
  ) {
    return obj;
  }
  let card = byLabel.get(label);
  // Two categories used the same label for different symbols.
  if (label === "Speaker" && glyph.codePointAt(0) === 0x1f50a) card = cards.get("tech-32");
  if (label === "Stop" && glyph.codePointAt(0) === 0x23f9) card = cards.get("arrows-16");
  return card ? { ...obj, iconId: card.id, text: label } : obj;
}
const colors = {
  Blue: "#2563eb",
  Green: "#059669",
  Yellow: "#ca8a04",
  Purple: "#7c3aed",
  Red: "#dc2626",
  Orange: "#ea580c",
  Black: "#171717",
  White: "#94a3b8",
};

export function CanvasIcon({ name, size = 22, color = "currentColor" }) {
  if (!Object.hasOwn(paths, name)) return null;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke={color}
      fill="none"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: paths[name] }}
    />
  );
}

function cardColor(card) {
  return colors[card.name.split(" ")[0]] || "#334155";
}

export function CardIcon({ id, size }) {
  const card = cards.get(id);
  return card ? <CanvasIcon name={card.icon} size={size} color={cardColor(card)} /> : null;
}

export function exportCardIcon(id, x, y, size) {
  const card = cards.get(id);
  if (!card) return "";
  return `<svg x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${cardColor(card)}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[card.icon]}</svg>`;
}
