import DOMPurify from "dompurify";

/**
 * Sanitizes HTML content to prevent XSS attacks.
 * Allows common formatting tags and images.
 */
export const sanitizeHTML = (html: string): string => {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr",
      "strong", "em", "u", "s", "span",
      "ul", "ol", "li",
      "a", "img",
      "div", "blockquote", "pre", "code"
    ],
    ALLOWED_ATTR: [
      "href", "name", "target", "src", "alt", "title", "style", "class",
      "width", "height"
    ],
    // Ensure links are safe
    ADD_ATTR: ["target"],
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed"],
    FORBID_ATTR: ["onerror", "onclick", "onload"],
  });
};

const OPENABLE_PROTOCOLS = ["http:", "https:", "blob:"];

/**
 * Opens a stored file or link in a new tab. Refuses javascript:/data: URLs and
 * cuts the opener link, so the opened page cannot navigate this tab.
 */
export const openExternal = (url?: string | null): void => {
  if (!url) return;
  try {
    const parsed = new URL(url, window.location.origin);
    if (!OPENABLE_PROTOCOLS.includes(parsed.protocol)) return;
    window.open(parsed.href, "_blank", "noopener,noreferrer");
  } catch {
    // Not a URL: nothing to open.
  }
};
