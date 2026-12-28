import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

/**
 * Release notes come from GitHub, so they are treated as untrusted. Only text structure and
 * https links survive. Relative links are dropped because they would point at this site.
 */
export function renderNotes(markdown: string): string {
  return sanitizeHtml(marked.parse(markdown, { async: false, gfm: true }), {
    allowedTags: [
      "h3",
      "h4",
      "h5",
      "p",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "code",
      "pre",
      "a",
      "blockquote",
      "br",
      "hr",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "del",
    ],
    allowedAttributes: { a: ["href", "rel"] },
    allowedSchemes: ["https"],
    allowProtocolRelative: false,
    transformTags: {
      h1: "h3",
      h2: "h3",
      h3: "h4",
      h4: "h5",
      h6: "h5",
      a: (tagName, attributes): sanitizeHtml.Tag => {
        const target = attributes.href ?? "";
        return target.startsWith("https://") ? { tagName, attribs: { href: target, rel: "nofollow noopener" } } : { tagName: "span", attribs: {} };
      },
    },
  });
}
