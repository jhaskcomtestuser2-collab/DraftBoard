export const FORM_BG_TEMPLATES = [
  {
    id: "paper",
    name: "Paper",
    accent: "#141413",
    style: { background: "#f5f4f0" },
  },
  {
    id: "dots",
    name: "Dot Grid",
    accent: "#2f55ff",
    style: {
      backgroundColor: "#faf9f6",
      backgroundImage: "radial-gradient(#d4d0c7 1px, transparent 1px)",
      backgroundSize: "20px 20px",
    },
  },
  {
    id: "ocean",
    name: "Ocean Mist",
    accent: "#2563eb",
    style: {
      background: "linear-gradient(135deg, #dbeafe 0%, #f0f9ff 50%, #e0e7ff 100%)",
    },
  },
  {
    id: "sunset",
    name: "Warm Peach",
    accent: "#ea580c",
    style: {
      background: "linear-gradient(135deg, #ffedd5 0%, #fff7ed 45%, #fce7f3 100%)",
    },
  },
  {
    id: "mint",
    name: "Sage Mint",
    accent: "#059669",
    style: {
      background: "linear-gradient(135deg, #d1fae5 0%, #ecfdf5 55%, #f0fdfa 100%)",
    },
  },
  {
    id: "lavender",
    name: "Soft Iris",
    accent: "#6366f1",
    style: {
      background: "linear-gradient(135deg, #ede9fe 0%, #f5f3ff 55%, #e0e7ff 100%)",
    },
  },
  {
    id: "graph",
    name: "Blueprint",
    accent: "#0f172a",
    style: {
      backgroundColor: "#f8fafc",
      backgroundImage:
        "linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)",
      backgroundSize: "24px 24px",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    accent: "#2f55ff",
    style: {
      background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    },
  },
];

export function getFormBgStyle(templateId) {
  const found = FORM_BG_TEMPLATES.find((t) => t.id === templateId);
  return found ? found.style : FORM_BG_TEMPLATES[0].style;
}
