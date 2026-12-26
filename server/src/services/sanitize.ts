import sanitizeHtml from "sanitize-html";

/**
 * The only markup we store: exactly what the editor can produce. Editor saves
 * and file imports both pass through here, so neither can smuggle in scripts.
 */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "h1", "h2", "h3", "ul", "ol", "li", "blockquote", "hr",
      "strong", "em", "u", "s", "a", "code", "pre",
    ],
    allowedAttributes: { a: ["href", "target", "rel"], ol: ["start"], code: ["class"] },
    allowedClasses: { code: [/^language-[\w-]+$/] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      b: "strong",
      i: "em",
      del: "s",
      h4: "h3",
      h5: "h3",
      h6: "h3",
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }),
    },
  });
}

/** First words of a document, for the list view. */
export function excerptOf(html: string, length = 140): string {
  const text = sanitizeHtml(html.replace(/<\/(p|h\d|li)>/g, " "), {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}
