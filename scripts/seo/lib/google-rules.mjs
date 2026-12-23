/**
 * Google Search rules for structured data, and checks that the structured data
 * matches what the page shows.
 *
 * In strict mode (this project's build) recommended properties are treated as
 * required, so no feature is left with a "missing field" warning, and the
 * site's own conventions apply. In standard mode, what Google requires is an
 * error and what it recommends is a warning.
 *
 * Sources (read 2026-12-22):
 * - ProfilePage   https://developers.google.com/search/docs/appearance/structured-data/profile-page
 * - Article       https://developers.google.com/search/docs/appearance/structured-data/article
 * - Breadcrumb    https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
 * - Site names    https://developers.google.com/search/docs/appearance/site-names
 * - Guidelines    https://developers.google.com/search/docs/appearance/structured-data/sd-policies
 */
import { isSubtypeOf } from "./vocabulary.mjs";

/** Article types Google documents. Other Article subtypes are not documented as supported. */
const GOOGLE_ARTICLE_TYPES = ["Article", "NewsArticle", "BlogPosting"];
const MIN_IMAGE_PIXELS = 50_000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
/** A date with a time and a time zone, as Google reads its DateTime properties. */
const ZONED_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const asList = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const typesOf = (node) => asList(node?.["@type"]);
const is = (node, type) => typesOf(node).some((candidate) => isSubtypeOf(candidate, type));
const normalise = (text) =>
  String(text)
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * @param {Map<string, object>} index  top-level nodes by @id
 * @param {object} page  what the page shows: { url, origin, isHome, title, description, text, links, now, strict }
 * @param {(url: string) => Promise<{width:number,height:number}|null>} imageAt  size of a same-origin image
 * @returns {{ issues: object[], features: string[] }}
 */
export async function googleRules(index, page, imageAt) {
  const issues = [];
  const features = new Set();
  const strict = page.strict ?? true;
  const report = (rule, message, at, level = "error") => issues.push({ rule, message, at, level });
  // Recommendations and doubts: errors in strict mode, warnings otherwise.
  const soft = (rule, message, at) => report(rule, message, at, strict ? "error" : "warning");
  const resolve = (value) =>
    value && typeof value === "object" && value["@id"] && Object.keys(value).length === 1
      ? index.get(value["@id"])
      : value;
  const label = (node) =>
    `${typesOf(node).join("/")} ${String(node["@id"] ?? "").replace(/^.*#/, "#")}`.trim();
  const pageText = normalise(page.text);
  const visible = (text) => pageText.includes(normalise(text));
  const isoDate = (value) => (typeof value === "string" && ISO_DAY.test(value) ? value : null);
  const tomorrow = new Date(page.now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  async function checkImages(images, at, minimumOne) {
    const list = asList(images).map(resolve);
    if (minimumOne && list.length === 0) soft("google.image-missing", "Add an image.", at);
    for (const image of list) {
      const url = typeof image === "string" ? image : (image?.contentUrl ?? image?.url);
      if (typeof url !== "string") {
        report("google.image-url", "Image has no contentUrl or url.", at);
        continue;
      }
      if (!url.startsWith(page.origin)) {
        if (!strict) continue;
        report(
          "google.image-host",
          `Image ${url} is not served from this site, so it cannot be checked.`,
          at,
        );
        continue;
      }
      const size = await imageAt(url);
      if (!size) {
        report("google.image-missing-file", `Image ${url} does not exist in the build.`, at);
      } else if (size.width * size.height < MIN_IMAGE_PIXELS) {
        soft(
          "google.image-small",
          `Image ${url} is ${size.width}×${size.height}; Google asks for at least ${MIN_IMAGE_PIXELS.toLocaleString("en")} pixels.`,
          at,
        );
      }
    }
  }

  function checkDates(node, created, modified, at) {
    const first = isoDate(node[created]);
    const last = isoDate(node[modified]);
    if (!first) soft("google.date-missing", `Add ${created} (ISO 8601).`, at);
    if (!last) soft("google.date-missing", `Add ${modified} (ISO 8601).`, at);
    // schema.org allows a date alone here, but Google documents these as
    // DateTime: Search Console reports "2026-01-10" as an invalid datetime.
    for (const [property, value] of [
      [created, first],
      [modified, last],
    ]) {
      if (value && !ZONED_DATE_TIME.test(value)) {
        soft(
          "google.datetime",
          `${property} "${value}" needs a time and time zone, such as "${value.slice(0, 10)}T09:00:00+00:00": Search Console reports a date alone as an invalid datetime.`,
          at,
        );
      }
    }
    if (first && last && last.slice(0, 10) < first.slice(0, 10)) {
      report(
        "google.date-order",
        `${modified} (${last}) is earlier than ${created} (${first}).`,
        at,
      );
    }
    for (const value of [first, last]) {
      if (value && value.slice(0, 10) > tomorrow) {
        soft("google.date-future", `${value} is in the future.`, at);
      }
    }
  }

  // Every node: the top-level ones and those nested inside them.
  const nodes = [];
  const seen = new Set();
  const collect = (value) => {
    if (Array.isArray(value)) return value.forEach(collect);
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    const isReference = Object.keys(value).join() === "@id";
    if (!isReference && value["@type"]) nodes.push(value);
    if (!isReference) Object.values(value).forEach(collect);
  };
  index.forEach((node) => collect(node));

  for (const node of nodes) {
    const at = label(node);

    // Types that would need data this site does not have (prices, ratings, reviews).
    if (
      is(node, "SoftwareApplication") &&
      !(node.offers && (node.aggregateRating || node.review))
    ) {
      soft(
        "google.software-app",
        "SoftwareApplication needs offers and a rating or review for Google; describe code with SoftwareSourceCode instead.",
        at,
      );
    }
    if (strict && (is(node, "Review") || is(node, "AggregateRating"))) {
      report("google.self-review", "Reviews and ratings of your own work are not allowed.", at);
    }
    if (strict && is(node, "ItemList") && !is(node, "BreadcrumbList")) {
      report(
        "google.item-list",
        "ItemList is only for supported carousels; this site has none.",
        at,
      );
    }

    if (is(node, "WebSite")) {
      if (!node.name) report("google.website-name", "WebSite needs a name (the site name).", at);
      if (node.url !== `${page.origin}/`) {
        soft("google.website-url", `WebSite url must be the home page, ${page.origin}/.`, at);
      }
      if (page.isHome && node.name) features.add("Site name");
    }

    if (is(node, "WebPage") && (strict || node.url !== undefined)) {
      if (node.url !== page.url) {
        soft(
          "content.page-url",
          `Page url ${node.url} does not match the canonical URL ${page.url}.`,
          at,
        );
      }
    }
    if (strict && is(node, "WebPage")) {
      if (node.name !== page.title) {
        report(
          "content.page-name",
          `Page name "${node.name}" does not match the <title> "${page.title}".`,
          at,
        );
      }
      if (node.description !== page.description) {
        report(
          "content.page-description",
          "Page description does not match the meta description.",
          at,
        );
      }
    }

    if (is(node, "ProfilePage")) {
      const person = resolve(node.mainEntity);
      if (!person || !(is(person, "Person") || is(person, "Organization"))) {
        report(
          "google.profile-main-entity",
          "ProfilePage mainEntity must be a Person or Organization.",
          at,
        );
      } else {
        const who = label(person);
        if (!person.name && !person.alternateName)
          report("google.profile-name", "mainEntity needs a name.", who);
        for (const recommended of ["description", "image", "sameAs"]) {
          if (!person[recommended]) {
            soft(
              "google.profile-recommended",
              `Add ${recommended} to ${who} (recommended by Google).`,
              who,
            );
          }
        }
        if (person.name && !visible(person.name)) {
          soft("content.not-visible", `"${person.name}" is not shown on the page.`, who);
        }
        await checkImages(person.image, who, strict);
        for (const link of strict ? asList(person.sameAs) : []) {
          if (!page.links.has(link)) {
            report("content.not-visible", `sameAs ${link} is not linked from the page.`, who);
          }
        }
      }
      checkDates(node, "dateCreated", "dateModified", at);
      features.add("Profile page");
    }

    if (is(node, "Article")) {
      if (!typesOf(node).some((type) => GOOGLE_ARTICLE_TYPES.includes(type))) {
        soft(
          "google.article-type",
          `Use ${GOOGLE_ARTICLE_TYPES.join(", ")}; Google does not document ${typesOf(node).join("/")}.`,
          at,
        );
      }
      if (!node.headline) soft("google.article-headline", "Add a headline.", at);
      else {
        if (node.headline.length > 110) {
          soft(
            "google.article-headline",
            `Headline is ${node.headline.length} characters; keep it under 110.`,
            at,
          );
        }
        for (const part of node.headline.split(": ")) {
          if (!visible(part))
            soft("content.not-visible", `Headline text "${part}" is not shown on the page.`, at);
        }
      }
      const authors = asList(node.author).map(resolve);
      if (authors.length === 0) soft("google.article-author", "Add an author.", at);
      for (const author of authors) {
        if (!(is(author, "Person") || is(author, "Organization"))) {
          soft("google.article-author", "Each author must be a Person or Organization.", at);
          continue;
        }
        if (!author.name) soft("google.article-author", "Author needs a name.", at);
        if (/^(by|posted by)\b/i.test(author.name ?? "")) {
          soft("google.article-author", "Author name must be only the name.", at);
        }
        if (!author.url && !author.sameAs) {
          soft("google.article-author", "Author needs a url (or sameAs) that identifies them.", at);
        }
      }
      await checkImages(node.image, at, true);
      checkDates(node, "datePublished", "dateModified", at);
      features.add("Article");
    }

    if (is(node, "BreadcrumbList")) {
      const items = asList(node.itemListElement).map(resolve);
      if (items.length < 2)
        report("google.breadcrumb", "A breadcrumb needs at least two items.", at);
      items.forEach((item, position) => {
        const where = `${at} › item ${position + 1}`;
        if (!is(item, "ListItem"))
          return report("google.breadcrumb", "Each item must be a ListItem.", where);
        if (item.position !== position + 1) {
          report(
            "google.breadcrumb",
            `position should be ${position + 1}, found ${item.position}.`,
            where,
          );
        }
        const target = typeof item.item === "object" ? resolve(item.item) : item.item;
        const name = item.name ?? target?.name;
        if (!name) report("google.breadcrumb", "Each item needs a name.", where);
        else if (!visible(name))
          soft("content.not-visible", `Breadcrumb "${name}" is not shown on the page.`, where);
        const url = typeof target === "string" ? target : target?.["@id"];
        const last = position === items.length - 1;
        if (!url && !last)
          report("google.breadcrumb", "Every item but the last needs an item URL.", where);
        if (url && last && url !== page.url) {
          soft("google.breadcrumb", `The last item should be this page (${page.url}).`, where);
        }
      });
      features.add("Breadcrumb");
    }

    if (is(node, "ImageObject")) {
      if (!node.contentUrl && !node.url)
        report("google.image-url", "ImageObject needs contentUrl.", at);
    }
  }

  return { issues, features: [...features] };
}
