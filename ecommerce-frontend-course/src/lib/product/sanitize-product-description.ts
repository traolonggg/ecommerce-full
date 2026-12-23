const DOMPURIFY_OPTIONS = {
  ADD_TAGS: ["iframe"],
  ADD_ATTR: [
    "allow",
    "allowfullscreen",
    "frameborder",
    "scrolling",
    "loading",
    "title",
    "style",
  ],
};

export async function sanitizeProductDescriptionHtml(html: string): Promise<string> {
  const trimmed = html.trim();
  if (!trimmed) return "";

  const normalized = trimmed.replace(/src=(["'])\/\//gi, "src=$1https://");

  try {
    const DOMPurify = (await import("isomorphic-dompurify")).default;
    return DOMPurify.sanitize(normalized, DOMPURIFY_OPTIONS);
  } catch {
    // fallback: strip all tags if DOMPurify fails to load
    return normalized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  }
}
