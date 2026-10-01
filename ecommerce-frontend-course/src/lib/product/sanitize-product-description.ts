import DOMPurify from "isomorphic-dompurify";

export function sanitizeProductDescriptionHtml(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) return "";

  const normalized = trimmed.replace(/src=(["'])\/\//gi, "src=$1https://");

  return DOMPurify.sanitize(normalized, {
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
  });
}
