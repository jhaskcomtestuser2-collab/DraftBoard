export const EDITOR_FONT_CATEGORIES = [
  "Sans Serif",
  "Serif",
  "Display",
  "Handwriting",
  "Monospace",
];

// 70 curated fonts (system + Google Fonts loaded dynamically on demand)
export const EDITOR_FONTS = [
  // ── Sans Serif (24) ─────────────────────────────────────────────
  { label: "Sans (Geist)", value: "var(--font-geist-sans), system-ui, sans-serif", category: "Sans Serif" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif", category: "Sans Serif" },
  { label: "Helvetica", value: "Helvetica, Arial, sans-serif", category: "Sans Serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif", category: "Sans Serif" },
  { label: "Trebuchet MS", value: "'Trebuchet MS', sans-serif", category: "Sans Serif" },
  { label: "Tahoma", value: "Tahoma, Geneva, sans-serif", category: "Sans Serif" },
  { label: "Inter", value: "'Inter', sans-serif", category: "Sans Serif", google: "Inter:wght@300;400;500;600;700" },
  { label: "Roboto", value: "'Roboto', sans-serif", category: "Sans Serif", google: "Roboto:wght@300;400;500;700" },
  { label: "Open Sans", value: "'Open Sans', sans-serif", category: "Sans Serif", google: "Open+Sans:wght@400;500;600;700" },
  { label: "Lato", value: "'Lato', sans-serif", category: "Sans Serif", google: "Lato:wght@300;400;700" },
  { label: "Montserrat", value: "'Montserrat', sans-serif", category: "Sans Serif", google: "Montserrat:wght@400;500;600;700" },
  { label: "Poppins", value: "'Poppins', sans-serif", category: "Sans Serif", google: "Poppins:wght@300;400;500;600;700" },
  { label: "Nunito", value: "'Nunito', sans-serif", category: "Sans Serif", google: "Nunito:wght@400;600;700" },
  { label: "Raleway", value: "'Raleway', sans-serif", category: "Sans Serif", google: "Raleway:wght@400;500;600;700" },
  { label: "DM Sans", value: "'DM Sans', sans-serif", category: "Sans Serif", google: "DM+Sans:wght@400;500;700" },
  { label: "Plus Jakarta Sans", value: "'Plus Jakarta Sans', sans-serif", category: "Sans Serif", google: "Plus+Jakarta+Sans:wght@400;500;600;700" },
  { label: "Work Sans", value: "'Work Sans', sans-serif", category: "Sans Serif", google: "Work+Sans:wght@400;500;600;700" },
  { label: "Manrope", value: "'Manrope', sans-serif", category: "Sans Serif", google: "Manrope:wght@400;500;600;700" },
  { label: "Source Sans 3", value: "'Source Sans 3', sans-serif", category: "Sans Serif", google: "Source+Sans+3:wght@400;500;600;700" },
  { label: "IBM Plex Sans", value: "'IBM Plex Sans', sans-serif", category: "Sans Serif", google: "IBM+Plex+Sans:wght@400;500;600;700" },
  { label: "Rubik", value: "'Rubik', sans-serif", category: "Sans Serif", google: "Rubik:wght@400;500;600;700" },
  { label: "Mulish", value: "'Mulish', sans-serif", category: "Sans Serif", google: "Mulish:wght@400;500;600;700" },
  { label: "Quicksand", value: "'Quicksand', sans-serif", category: "Sans Serif", google: "Quicksand:wght@400;500;600;700" },
  { label: "Outfit", value: "'Outfit', sans-serif", category: "Sans Serif", google: "Outfit:wght@400;500;600;700" },

  // ── Serif (18) ──────────────────────────────────────────────────
  { label: "Georgia", value: "Georgia, serif", category: "Serif" },
  { label: "Times New Roman", value: "'Times New Roman', serif", category: "Serif" },
  { label: "Garamond", value: "Garamond, 'Times New Roman', serif", category: "Serif" },
  { label: "Palatino", value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif", category: "Serif" },
  { label: "Merriweather", value: "'Merriweather', serif", category: "Serif", google: "Merriweather:wght@300;400;700" },
  { label: "Playfair Display", value: "'Playfair Display', serif", category: "Serif", google: "Playfair+Display:wght@400;600;700" },
  { label: "Lora", value: "'Lora', serif", category: "Serif", google: "Lora:wght@400;500;600;700" },
  { label: "PT Serif", value: "'PT Serif', serif", category: "Serif", google: "PT+Serif:wght@400;700" },
  { label: "Libre Baskerville", value: "'Libre Baskerville', serif", category: "Serif", google: "Libre+Baskerville:wght@400;700" },
  { label: "EB Garamond", value: "'EB Garamond', serif", category: "Serif", google: "EB+Garamond:wght@400;500;600;700" },
  { label: "Crimson Text", value: "'Crimson Text', serif", category: "Serif", google: "Crimson+Text:wght@400;600;700" },
  { label: "Source Serif 4", value: "'Source Serif 4', serif", category: "Serif", google: "Source+Serif+4:wght@400;500;600;700" },
  { label: "Noto Serif", value: "'Noto Serif', serif", category: "Serif", google: "Noto+Serif:wght@400;700" },
  { label: "Cormorant Garamond", value: "'Cormorant Garamond', serif", category: "Serif", google: "Cormorant+Garamond:wght@400;600;700" },
  { label: "DM Serif Display", value: "'DM Serif Display', serif", category: "Serif", google: "DM+Serif+Display" },
  { label: "Spectral", value: "'Spectral', serif", category: "Serif", google: "Spectral:wght@400;500;600;700" },
  { label: "Bitter", value: "'Bitter', serif", category: "Serif", google: "Bitter:wght@400;500;700" },
  { label: "Cinzel", value: "'Cinzel', serif", category: "Serif", google: "Cinzel:wght@400;600;700" },

  // ── Display (12) ────────────────────────────────────────────────
  { label: "Bebas Neue", value: "'Bebas Neue', sans-serif", category: "Display", google: "Bebas+Neue" },
  { label: "Oswald", value: "'Oswald', sans-serif", category: "Display", google: "Oswald:wght@400;500;600;700" },
  { label: "Anton", value: "'Anton', sans-serif", category: "Display", google: "Anton" },
  { label: "Archivo Black", value: "'Archivo Black', sans-serif", category: "Display", google: "Archivo+Black" },
  { label: "Abril Fatface", value: "'Abril Fatface', serif", category: "Display", google: "Abril+Fatface" },
  { label: "Righteous", value: "'Righteous', sans-serif", category: "Display", google: "Righteous" },
  { label: "Syne", value: "'Syne', sans-serif", category: "Display", google: "Syne:wght@400;600;700" },
  { label: "Space Grotesk", value: "'Space Grotesk', sans-serif", category: "Display", google: "Space+Grotesk:wght@400;500;600;700" },
  { label: "Fraunces", value: "'Fraunces', serif", category: "Display", google: "Fraunces:wght@400;600;700" },
  { label: "Bricolage Grotesque", value: "'Bricolage Grotesque', sans-serif", category: "Display", google: "Bricolage+Grotesque:wght@400;600;700" },
  { label: "Comfortaa", value: "'Comfortaa', sans-serif", category: "Display", google: "Comfortaa:wght@400;600;700" },
  { label: "Lobster", value: "'Lobster', cursive", category: "Display", google: "Lobster" },

  // ── Handwriting & Script (8) ────────────────────────────────────
  { label: "Caveat", value: "'Caveat', cursive", category: "Handwriting", google: "Caveat:wght@400;600;700" },
  { label: "Pacifico", value: "'Pacifico', cursive", category: "Handwriting", google: "Pacifico" },
  { label: "Dancing Script", value: "'Dancing Script', cursive", category: "Handwriting", google: "Dancing+Script:wght@400;600;700" },
  { label: "Satisfy", value: "'Satisfy', cursive", category: "Handwriting", google: "Satisfy" },
  { label: "Great Vibes", value: "'Great Vibes', cursive", category: "Handwriting", google: "Great+Vibes" },
  { label: "Indie Flower", value: "'Indie Flower', cursive", category: "Handwriting", google: "Indie+Flower" },
  { label: "Kalam", value: "'Kalam', cursive", category: "Handwriting", google: "Kalam:wght@400;700" },
  { label: "Patrick Hand", value: "'Patrick Hand', cursive", category: "Handwriting", google: "Patrick+Hand" },

  // ── Monospace (8) ───────────────────────────────────────────────
  { label: "Mono (Geist)", value: "var(--font-geist-mono), monospace", category: "Monospace" },
  { label: "Courier New", value: "'Courier New', Courier, monospace", category: "Monospace" },
  { label: "Fira Code", value: "'Fira Code', monospace", category: "Monospace", google: "Fira+Code:wght@400;500;600;700" },
  { label: "JetBrains Mono", value: "'JetBrains Mono', monospace", category: "Monospace", google: "JetBrains+Mono:wght@400;500;700" },
  { label: "Source Code Pro", value: "'Source Code Pro', monospace", category: "Monospace", google: "Source+Code+Pro:wght@400;600;700" },
  { label: "IBM Plex Mono", value: "'IBM Plex Mono', monospace", category: "Monospace", google: "IBM+Plex+Mono:wght@400;500;700" },
  { label: "Roboto Mono", value: "'Roboto Mono', monospace", category: "Monospace", google: "Roboto+Mono:wght@400;500;700" },
  { label: "Space Mono", value: "'Space Mono', monospace", category: "Monospace", google: "Space+Mono:wght@400;700" },
];

const loadedGoogleFonts = new Set();

export function loadGoogleFont(fontValue) {
  if (typeof document === "undefined" || !fontValue) return;
  const entry = EDITOR_FONTS.find(
    (f) => f.value === fontValue || f.label === fontValue
  );
  if (!entry?.google || loadedGoogleFonts.has(entry.google)) return;

  loadedGoogleFonts.add(entry.google);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${entry.google}&display=swap`;
  link.dataset.draftboardFont = entry.label;
  document.head.appendChild(link);
}

export function preloadFontsFromHtml(html) {
  if (typeof document === "undefined" || !html) return;
  for (const font of EDITOR_FONTS) {
    if (!font.google) continue;
    if (html.includes(font.label)) {
      loadGoogleFont(font.value);
    }
  }
}
