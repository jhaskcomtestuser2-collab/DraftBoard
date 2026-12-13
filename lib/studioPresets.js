export const STUDIO_FORMATS = [
  { id: "ig-post", label: "Instagram Post", width: 1080, height: 1080, ratio: "1:1" },
  { id: "ig-story", label: "Instagram Story", width: 1080, height: 1920, ratio: "9:16" },
  { id: "yt-thumb", label: "YouTube Thumbnail", width: 1280, height: 720, ratio: "16:9" },
  { id: "linkedin-banner", label: "LinkedIn Banner", width: 1584, height: 396, ratio: "4:1" },
  { id: "slide-16-9", label: "Presentation Deck", width: 1280, height: 720, ratio: "16:9" },
  { id: "poster", label: "Poster", width: 1080, height: 1350, ratio: "4:5" },
  { id: "flyer", label: "Flyer", width: 816, height: 1056, ratio: "Letter" },
  { id: "resume", label: "Resume", width: 794, height: 1123, ratio: "A4" },
  { id: "business-card", label: "Business Card", width: 1050, height: 600, ratio: "7:4" },
];

export const STUDIO_GRADIENTS = [
  { id: "solid-white", label: "Pure White", css: "#ffffff" },
  { id: "solid-cream", label: "Warm Cream", css: "#faf9f6" },
  { id: "solid-ink", label: "Obsidian", css: "#141413" },
  { id: "grad-blue", label: "Ocean Blue", css: "linear-gradient(135deg, #2f55ff 0%, #60a5fa 100%)" },
  { id: "grad-sunset", label: "Sunset Coral", css: "linear-gradient(135deg, #f97316 0%, #ec4899 100%)" },
  { id: "grad-emerald", label: "Mint Canopy", css: "linear-gradient(135deg, #059669 0%, #34d399 100%)" },
  { id: "grad-violet", label: "Royal Dusk", css: "linear-gradient(135deg, #4f46e5 0%, #9333ea 100%)" },
  {
    id: "grad-midnight",
    label: "Midnight Radial",
    css: "radial-gradient(circle at 20% 20%, #2f55ff 0%, #0f172a 70%)",
  },
  { id: "pattern-dots", label: "Dot Grid", css: "radial-gradient(#cbd5e1 1.5px, #ffffff 1.5px)" },
  {
    id: "pattern-grid",
    label: "Blueprint Grid",
    css: "linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)",
  },
];

export const DEFAULT_BRAND_KIT = {
  colors: ["#141413", "#2f55ff", "#f59e0b", "#10b981", "#e11d48", "#faf9f6"],
  headingFont: "Geist, system-ui, sans-serif",
  bodyFont: "Inter, system-ui, sans-serif",
  brandName: "Draftboard",
};

export function createStarterPage() {
  return {
    id: crypto.randomUUID(),
    name: "",
    background: "#ffffff",
    backgroundSize: "auto",
    transition: "fade",
    speakerNotes: "",
    elements: [],
  };
}

export function validDimensions(w, h) {
  return [w, h].every((n) => Number.isInteger(n) && n >= 64 && n <= 4096);
}
