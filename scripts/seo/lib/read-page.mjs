/** Extracts what the SEO checks need from one built HTML page. */
import { parse } from "node-html-parser";

const clean = (text) => text.replace(/\s+/g, " ").trim();

export function readPage(html) {
  const root = parse(html, { comment: false });
  const head = root.querySelector("head");
  const metas = root.querySelectorAll("meta");
  const byAttribute = (attribute, key) =>
    metas
      .filter((meta) => meta.getAttribute(attribute) === key)
      .map((meta) => meta.getAttribute("content") ?? "");

  // Visible text: the body without scripts (Next.js inlines its data there) or styles.
  const body = parse(root.querySelector("body")?.toString() ?? "");
  body.querySelectorAll("script, style, noscript, template").forEach((node) => node.remove());

  const links = root.querySelectorAll("link");
  const linkHrefs = (pattern) =>
    links
      .filter((link) => pattern.test(link.getAttribute("rel") ?? ""))
      .map((link) => link.getAttribute("href") ?? "");

  const images = root.querySelectorAll("img").map((img) => ({
    src: img.getAttribute("src") ?? "",
    srcset: (img.getAttribute("srcset") ?? "")
      .split(",")
      .map((entry) => entry.trim().split(/\s+/)[0])
      .filter(Boolean),
    alt: img.getAttribute("alt"),
  }));

  return {
    // False for fragments and verification files that are not whole pages.
    isDocument: Boolean(root.querySelector("html") && head),
    lang: root.querySelector("html")?.getAttribute("lang") ?? null,
    charset: Boolean(root.querySelector("meta[charset]")),
    // Only the document title: SVG icons in the body have <title> elements too.
    titles: (head?.querySelectorAll("title") ?? []).map((title) => title.text),
    meta: (name) => byAttribute("name", name),
    property: (name) => byAttribute("property", name),
    canonicals: linkHrefs(/^canonical$/),
    iconHrefs: linkHrefs(/(^|\s)(icon|apple-touch-icon|manifest)(\s|$)/),
    manifestHrefs: linkHrefs(/(^|\s)manifest(\s|$)/),
    jsonLd: root
      .querySelectorAll('script[type="application/ld+json"]')
      .map((script) => script.rawText),
    h1: root.querySelectorAll("h1").map((h1) => clean(h1.structuredText)),
    images,
    links: new Set(
      root
        .querySelectorAll("a")
        .map((a) => a.getAttribute("href"))
        .filter(Boolean),
    ),
    text: clean(body.structuredText),
  };
}
