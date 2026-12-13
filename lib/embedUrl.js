export function parseEmbedUrl(rawUrl) {
  const input = String(rawUrl || "").trim();
  if (!input) return null;

  let url;
  try {
    url = new URL(input.startsWith("http") ? input : `https://${input}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").toLowerCase();

  // YouTube
  if (host === "youtube.com" || host === "m.youtube.com") {
    const v = url.searchParams.get("v");
    if (v) {
      return {
        provider: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${v}`,
        width: 480,
        height: 296,
      };
    }
    const shortsMatch = url.pathname.match(/\/shorts\/([a-zA-Z0-9_-]+)/);
    if (shortsMatch) {
      return {
        provider: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${shortsMatch[1]}`,
        width: 300,
        height: 460,
      };
    }
    const embedMatch = url.pathname.match(/\/embed\/([a-zA-Z0-9_-]+)/);
    if (embedMatch) {
      return {
        provider: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${embedMatch[1]}`,
        width: 480,
        height: 296,
      };
    }
  }
  if (host === "youtu.be") {
    const id = url.pathname.replace(/^\/+/, "").split("/")[0];
    if (id) {
      return {
        provider: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${id}`,
        width: 480,
        height: 296,
      };
    }
  }

  // Vimeo
  if (host === "vimeo.com") {
    const id = url.pathname.replace(/^\/+/, "").split("/")[0];
    if (/^\d+$/.test(id)) {
      return {
        provider: "Vimeo",
        embedUrl: `https://player.vimeo.com/video/${id}`,
        width: 480,
        height: 296,
      };
    }
  }

  // Loom
  if (host === "loom.com" && url.pathname.includes("/share/")) {
    const id = url.pathname.split("/share/")[1]?.split("/")[0];
    if (id) {
      return {
        provider: "Loom",
        embedUrl: `https://www.loom.com/embed/${id}`,
        width: 480,
        height: 296,
      };
    }
  }

  // Figma
  if (host === "figma.com" || host === "www.figma.com") {
    return {
      provider: "Figma",
      embedUrl: `https://www.figma.com/embed?embed_host=draftboard&url=${encodeURIComponent(
        url.toString()
      )}`,
      width: 520,
      height: 340,
    };
  }

  // Generic HTTPS iframe fallback
  if (url.protocol === "https:" || url.protocol === "http:") {
    return {
      provider: host,
      embedUrl: url.toString(),
      width: 460,
      height: 300,
    };
  }

  return null;
}
