/**
 * Audits a built static site for search: every page's head tags, its
 * structured data (schema.org vocabulary, graph, Google rules, and agreement
 * with what the page shows), and the site files (sitemap.xml, robots.txt,
 * llms.txt, the web manifest, the favicon).
 *
 * Two modes:
 * - "strict", this project's build (`npm run seo:check`, the dashboard and the
 *   tests): every rule, including the site's own conventions, and every
 *   finding is an error.
 * - "standard", the Marketplace action's default for other sites: broken or
 *   invalid markup and Google's requirements are errors; recommendations and
 *   conventions are warnings. Pages marked noindex are skipped, pages may have
 *   no structured data, and clean URLs (/about for about.html) resolve.
 */
import { readdir, readFile, realpath, stat } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { googleRules } from "./google-rules.mjs";
import { imageSize } from "./image-size.mjs";
import { readPage } from "./read-page.mjs";
import { urlProblem, validateJsonLd } from "./validate-jsonld.mjs";
import { isSubtypeOf, vocabularyVersion } from "./vocabulary.mjs";

export const LIMITS = { title: [10, 65], description: [50, 160] };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const W3C_DATETIME = /^\d{4}(-\d{2}(-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?)?)?$/;
const TWITTER_CARDS = ["summary", "summary_large_image", "app", "player"];

/** The site files a run can require. */
export const SITE_FILES = ["sitemap", "robots", "llms", "manifest", "favicon"];

/** This project's settings: every rule, every finding an error. */
export const PROJECT_OPTIONS = Object.freeze({
  mode: "strict",
  require: ["sitemap", "robots", "llms", "manifest", "favicon"],
  socialCards: true,
  ogImageSize: "1200x630",
  errorPages: ["/404.html", "/404/", "/_not-found/"],
});

/** Settings for other sites: the Marketplace action's defaults. */
export const STANDARD_OPTIONS = Object.freeze({
  mode: "standard",
  require: ["sitemap", "robots"],
  socialCards: true,
  ogImageSize: "",
  errorPages: ["/404.html", "/404/", "/_not-found/"],
});

async function htmlFiles(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "_next" && !entry.name.startsWith("."))
        found.push(...(await htmlFiles(path)));
    } else if (entry.name.endsWith(".html")) {
      found.push(path);
    }
  }
  return found.sort();
}

function pathOf(outDir, file) {
  const rel = relative(outDir, file).split(sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

/** "1200x630" to { width, height }; empty or "any" to null. */
function parseSize(value) {
  if (!value || value === "any") return null;
  const match = /^(\d+)\s*[x×]\s*(\d+)$/i.exec(String(value).trim());
  if (!match) throw new Error(`og-image-size "${value}" is not WIDTHxHEIGHT, such as 1200x630.`);
  return { width: Number(match[1]), height: Number(match[2]) };
}

/** Sorted-key JSON, to compare entities that appear on several pages. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stable(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Every string in a JSON value, with where it was found. */
function strings(value, at = "", found = []) {
  if (typeof value === "string") found.push({ value, at });
  else if (Array.isArray(value)) value.forEach((item, n) => strings(item, `${at}[${n}]`, found));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value))
      strings(item, at ? `${at}.${key}` : key, found);
  }
  return found;
}

/** Whether robots.txt blocks every crawler from the whole site. */
function blocksEverything(robotsText) {
  let agents = [];
  let inRules = false;
  const blocked = new Set();
  const allowed = new Set();
  for (const raw of robotsText.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const match = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, field, value] = match;
    if (/^user-agent$/i.test(field)) {
      if (inRules) agents = [];
      inRules = false;
      agents.push(value.trim().toLowerCase());
    } else {
      inRules = true;
      if (!agents.includes("*")) continue;
      if (/^disallow$/i.test(field) && value.trim() === "/") blocked.add("*");
      if (/^allow$/i.test(field) && value.trim() === "/") allowed.add("*");
    }
  }
  return blocked.has("*") && !allowed.has("*");
}

/**
 * @param {object} args
 * @param {string} args.outDir  the built site
 * @param {string} [args.expectedOrigin]  the public origin the pages must use
 * @param {object} [args.options]  see PROJECT_OPTIONS (the default) and STANDARD_OPTIONS
 */
export async function auditSite({
  outDir,
  expectedOrigin,
  env = process.env,
  now = new Date(),
  options = {},
}) {
  const settings = { ...PROJECT_OPTIONS, ...options };
  const strict = settings.mode === "strict";
  if (!["strict", "standard"].includes(settings.mode))
    throw new Error(`mode "${settings.mode}" is not "strict" or "standard".`);
  const required = new Set(settings.require);
  for (const name of required) {
    if (!SITE_FILES.includes(name))
      throw new Error(`Unknown site file "${name}"; use ${SITE_FILES.join(", ")}.`);
  }
  const ogSize = parseSize(settings.ogImageSize);
  const levelOf = (level) => (strict ? "error" : level);
  const root = resolve(outDir);
  // Every file read must be inside the site folder, also after following
  // symbolic links: URLs in a page decide which files are opened.
  const realRoot = await realpath(root).catch(() => root);
  const inside = (path) => path === realRoot || path.startsWith(realRoot + sep);
  const fileInside = async (path) => {
    try {
      const real = await realpath(path);
      return inside(real) && (await stat(real)).isFile();
    } catch {
      return false;
    }
  };
  const readInside = async (path) => ((await fileInside(path)) ? readFile(path, "utf8") : null);

  const siteIssues = [];
  const siteReport = (rule, message, at = "site", level = "error") =>
    siteIssues.push({ rule, message, at, level: levelOf(level) });
  const siteWarn = (rule, message, at) => siteReport(rule, message, at, "warning");

  // Files: exact paths in strict mode; standard mode also finds /about as about.html.
  const fileFor = (pathname) => {
    let decoded = pathname;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      // Keep the raw path.
    }
    const file = decoded.endsWith("/") ? join(root, decoded, "index.html") : join(root, decoded);
    return file === root || file.startsWith(root + sep) ? file : join(root, "\0");
  };
  const locate = async (pathname) => {
    const exact = fileFor(pathname);
    if (await fileInside(exact)) return exact;
    if (strict || pathname.endsWith("/")) return null;
    for (const candidate of [`${exact}.html`, join(exact, "index.html")]) {
      if (await fileInside(candidate)) return candidate;
    }
    return null;
  };

  const homeFile = join(root, "index.html");
  if (!(await fileInside(homeFile))) {
    throw new Error(`No index.html in ${outDir}. Build the site first.`);
  }

  // The origin every URL must use: the home page's canonical URL.
  const home = readPage(await readFile(homeFile, "utf8"));
  let origin = "";
  try {
    origin = home.canonicals[0] ? new URL(home.canonicals[0]).origin : "";
  } catch {
    origin = "";
  }
  if (!origin && expectedOrigin && !strict) origin = expectedOrigin;
  if (!origin) {
    throw new Error(
      "Cannot tell the site's address: add a canonical link to the home page" +
        (strict ? "." : ", or set site-url."),
    );
  }
  if (!origin.startsWith("https://")) siteWarn("site.origin", `Origin ${origin} is not https.`);
  if (expectedOrigin && origin !== expectedOrigin) {
    siteReport(
      "site.origin",
      `Pages use ${origin}, but the expected address is ${expectedOrigin}.`,
    );
  }

  const sameOrigin = (url) => {
    try {
      return new URL(url).origin === origin;
    } catch {
      return false;
    }
  };
  const resolves = async (url) => {
    try {
      return (await locate(new URL(url, origin).pathname)) !== null;
    } catch {
      return false;
    }
  };
  const sizeCache = new Map();
  const imageAt = async (url) => {
    if (!sameOrigin(url)) return null;
    const { pathname } = new URL(url);
    if (!sizeCache.has(pathname)) {
      const file = await locate(pathname);
      sizeCache.set(pathname, file ? await imageSize(file) : null);
    }
    return sizeCache.get(pathname);
  };
  const isErrorPage = (path) =>
    settings.errorPages.some((entry) =>
      entry.endsWith("/") ? path.startsWith(entry) : path === entry,
    );

  const pages = [];
  const entities = new Map();

  for (const file of await htmlFiles(root)) {
    if (!(await fileInside(file))) continue;
    const path = pathOf(root, file);
    const page = readPage(await readFile(file, "utf8"));
    if (!strict && !page.isDocument) continue;
    const robotsValues = [...page.meta("robots"), ...page.meta("googlebot")];
    const noindex = robotsValues.some((value) => /\b(noindex|none)\b/i.test(value));
    const errorPage = isErrorPage(path);
    const record = {
      path,
      url: `${origin}${path}`,
      file: relative(root, file).split(sep).join("/"),
      indexable: !errorPage && (strict || !noindex),
      title: page.titles[0] ?? "",
      description: page.meta("description")[0] ?? "",
      canonical: page.canonicals[0] ?? "",
      robots: robotsValues.join(" · "),
      image: page.property("og:image")[0] ?? "",
      features: [],
      nodes: [],
      jsonLd: null,
      issues: [],
    };
    pages.push(record);
    const report = (rule, message, at = "page", level = "error") =>
      record.issues.push({ rule, message, at, level: levelOf(level) });
    const warn = (rule, message, at) => report(rule, message, at, "warning");
    const one = (values, label, levelIfMissing = "error") => {
      if (values.length !== 1) {
        report(
          "head.count",
          `Expected one ${label}, found ${values.length}.`,
          "head",
          values.length > 1 ? "error" : levelIfMissing,
        );
      }
      return values[0];
    };

    if (!record.indexable) {
      if (strict) {
        if (!page.meta("robots").some((value) => /noindex/.test(value))) {
          report("error-page.indexable", "Error pages must be marked noindex.", "head");
        }
        if (page.canonicals.length)
          report("error-page.canonical", "Error pages must not have a canonical URL.", "head");
        if (page.jsonLd.length)
          report("error-page.jsonld", "Error pages must not have structured data.", "head");
      }
      continue;
    }

    // ---- Head tags ----
    const langPattern = strict ? /^[a-z]{2}(-[A-Z]{2})?$/ : /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
    if (!langPattern.test(page.lang ?? ""))
      warn("head.lang", `<html lang="${page.lang ?? ""}"> is not a language tag.`, "head");
    if (strict && page.lang !== home.lang)
      report(
        "head.lang",
        `Language ${page.lang} differs from the home page (${home.lang}).`,
        "head",
      );
    if (!page.charset) warn("head.charset", "Missing <meta charset>.", "head");
    one(page.meta("viewport"), "viewport meta tag", "warning");

    const title = one(page.titles, "<title>") ?? "";
    const [tMin, tMax] = LIMITS.title;
    if (title && (title.length < tMin || title.length > tMax)) {
      warn(
        "head.title-length",
        `Title is ${title.length} characters; keep it between ${tMin} and ${tMax}.`,
        "head",
      );
    } else if (!title && strict) {
      report(
        "head.title-length",
        `Title is 0 characters; keep it between ${tMin} and ${tMax}.`,
        "head",
      );
    }
    const description = one(page.meta("description"), "meta description", "warning") ?? "";
    const [dMin, dMax] = LIMITS.description;
    if ((description || strict) && (description.length < dMin || description.length > dMax)) {
      warn(
        "head.description-length",
        `Description is ${description.length} characters; keep it between ${dMin} and ${dMax}.`,
        "head",
      );
    }
    const canonical = one(page.canonicals, "canonical link", "warning");
    if (canonical && strict) {
      if (canonical !== record.url) {
        report(
          "head.canonical",
          `Canonical ${canonical} should be this page, ${record.url}.`,
          "head",
        );
      }
    } else if (canonical) {
      let target = null;
      try {
        target = new URL(canonical);
      } catch {
        target = null;
      }
      if (!target || !/^https?:$/.test(target.protocol)) {
        report("head.canonical", `Canonical ${canonical} is not an absolute URL.`, "head");
      } else if (target.origin !== origin) {
        warn("head.canonical", `Canonical points to another site, ${target.origin}.`, "head");
      } else if ((await locate(target.pathname)) !== file) {
        warn(
          "head.canonical",
          `Canonical ${canonical} is a different page, so search engines index that page instead.`,
          "head",
        );
      } else {
        record.url = `${target.origin}${target.pathname}`;
      }
    }

    const robots = page.meta("robots").join(", ");
    const googlebot = page.meta("googlebot").join(", ");
    if (strict) {
      if (/noindex|nofollow|none/.test(`${robots} ${googlebot}`))
        report(
          "head.robots",
          `Page is blocked: robots "${robots}", googlebot "${googlebot}".`,
          "head",
        );
      if (!/max-image-preview:large/.test(googlebot))
        report("head.robots", "googlebot should allow max-image-preview:large.", "head");
    } else if (/\bnofollow\b/i.test(`${robots} ${googlebot}`)) {
      warn("head.robots", "Page is marked nofollow, so its links are not followed.", "head");
    }

    // Open Graph and Twitter cards.
    if (settings.socialCards) {
      const ogTags = strict
        ? [
            "og:title",
            "og:description",
            "og:url",
            "og:type",
            "og:site_name",
            "og:locale",
            "og:image",
            "og:image:width",
            "og:image:height",
            "og:image:alt",
          ]
        : ["og:title", "og:type", "og:image", "og:url"];
      for (const key of ogTags) one(page.property(key), key);
      const ogUrl = page.property("og:url")[0];
      if ((strict || ogUrl !== undefined) && ogUrl !== record.url)
        report("head.og-url", "og:url must equal the canonical URL.", "head");
      if (strict) {
        if (page.property("og:description")[0] !== description)
          report(
            "head.og-description",
            "og:description should match the meta description.",
            "head",
          );
        if (page.property("og:locale")[0] !== (page.lang ?? "").replace("-", "_"))
          report(
            "head.og-locale",
            `og:locale should be ${(page.lang ?? "").replace("-", "_")}.`,
            "head",
          );
      }
      const ogImage = page.property("og:image")[0];
      if (ogImage) {
        const problem = urlProblem(ogImage, origin, { strict });
        const size = await imageAt(ogImage);
        const declaredWidth = page.property("og:image:width")[0];
        const declaredHeight = page.property("og:image:height")[0];
        if (problem) report("head.og-image", `og:image ${problem}.`, "head");
        else if (!strict && !sameOrigin(ogImage)) {
          // Hosted elsewhere: nothing in the build to measure.
        } else if (!size)
          report("head.og-image", `og:image ${ogImage} is missing from the build.`, "head");
        else if (ogSize && (size.width !== ogSize.width || size.height !== ogSize.height)) {
          report(
            "head.og-image",
            `og:image is ${size.width}×${size.height}; use ${ogSize.width}×${ogSize.height}.`,
            "head",
          );
        } else if (
          (strict || declaredWidth !== undefined || declaredHeight !== undefined) &&
          (declaredWidth !== String(size.width) || declaredHeight !== String(size.height))
        ) {
          report(
            "head.og-image",
            "og:image:width and og:image:height do not match the image.",
            "head",
          );
        } else if (!strict && (size.width < 200 || size.height < 200)) {
          warn(
            "head.og-image",
            `og:image is ${size.width}×${size.height}; most networks need at least 200×200.`,
            "head",
          );
        }
      }
      const card = page.meta("twitter:card")[0];
      if (strict) {
        if (card !== "summary_large_image")
          report("head.twitter", 'twitter:card should be "summary_large_image".', "head");
        for (const key of ["twitter:title", "twitter:description", "twitter:image"])
          one(page.meta(key), key);
      } else if (card === undefined) {
        warn("head.twitter", "Add a twitter:card meta tag, such as summary_large_image.", "head");
      } else if (!TWITTER_CARDS.includes(card)) {
        report("head.twitter", `twitter:card "${card}" is not a card type.`, "head");
      }
    }

    for (const [variable, name] of [
      ["GOOGLE_SITE_VERIFICATION", "google-site-verification"],
      ["BING_SITE_VERIFICATION", "msvalidate.01"],
    ]) {
      if (env[variable] && page.meta(name)[0] !== env[variable]) {
        report(
          "head.verification",
          `${variable} is set but the ${name} tag is missing or different.`,
          "head",
        );
      }
    }
    for (const href of page.iconHrefs) {
      if (!(await resolves(href)))
        report("head.icon", `Icon or manifest ${href} is missing from the build.`, "head");
    }

    // ---- Page content ----
    if (strict) {
      if (page.h1.length !== 1 || !page.h1[0])
        report("content.h1", `Expected one non-empty <h1>, found ${page.h1.length}.`, "content");
    } else if (!page.h1.some(Boolean)) {
      warn("content.h1", "The page has no <h1> heading.", "content");
    }
    page.images
      .filter((img) => img.alt === null)
      .forEach((img) =>
        warn("content.img-alt", `<img src="${img.src}"> has no alt attribute.`, "content"),
      );

    // ---- Structured data ----
    if (strict && page.jsonLd.length !== 1) {
      report(
        "structure.script-count",
        `Expected one JSON-LD script, found ${page.jsonLd.length}.`,
        "structured data",
      );
      continue;
    }
    const documents = [];
    page.jsonLd.forEach((raw, number) => {
      try {
        documents.push(JSON.parse(raw));
      } catch (error) {
        const which = page.jsonLd.length > 1 ? ` (script ${number + 1})` : "";
        report(
          "structure.json",
          `JSON-LD${which} does not parse: ${error.message}`,
          "structured data",
        );
      }
    });
    if (documents.length === 0) continue;
    record.jsonLd = documents.length === 1 ? documents[0] : documents;
    const validation = validateJsonLd(documents, { origin, strict });
    validation.issues.forEach((issue) =>
      record.issues.push({ ...issue, level: levelOf(issue.level) }),
    );
    const google = await googleRules(
      validation.index,
      {
        url: record.url,
        origin,
        isHome: path === "/",
        title,
        description,
        text: page.text,
        links: page.links,
        now,
        strict,
      },
      imageAt,
    );
    google.issues.forEach((issue) => record.issues.push({ ...issue, level: levelOf(issue.level) }));
    record.features = google.features;
    record.nodes = validation.nodes.map((node, position) => ({
      id: typeof node["@id"] === "string" ? node["@id"] : null,
      label: validation.labels[position],
      types: [].concat(node["@type"] ?? []),
    }));
    record.updated = validation.pageNode?.dateModified ?? validation.pageNode?.dateCreated ?? null;

    // Open Graph type agrees with the structured data.
    if (strict && settings.socialCards) {
      const pageTypes = [].concat(validation.pageNode?.["@type"] ?? []);
      const expectedOgType = pageTypes.includes("ProfilePage")
        ? "profile"
        : validation.nodes.some((node) =>
              [].concat(node["@type"]).some((type) => isSubtypeOf(type, "Article")),
            )
          ? "article"
          : "website";
      if (page.property("og:type")[0] !== expectedOgType)
        report(
          "head.og-type",
          `og:type should be "${expectedOgType}" for this page's structured data.`,
          "head",
        );
    }

    // Every same-site URL in the structured data leads somewhere real.
    for (const { value, at } of strings(documents.length === 1 ? documents[0] : documents)) {
      if (!sameOrigin(value) || at.endsWith("@id")) continue;
      if (!(await resolves(value.split("#")[0])))
        report("content.broken-url", `${value} (at ${at}) is not in the build.`, "structured data");
    }

    for (const node of validation.nodes) {
      const id = node["@id"];
      if (typeof id !== "string") continue;
      const entry = entities.get(id) ?? {
        id,
        types: [].concat(node["@type"]),
        pages: [],
        versions: new Map(),
      };
      entry.pages.push(path);
      const key = stable(node);
      entry.versions.set(key, [...(entry.versions.get(key) ?? []), path]);
      entities.set(id, entry);
    }
  }

  const indexable = pages.filter((page) => page.indexable);

  // ---- Across pages ----
  for (const field of strict ? ["title", "description", "canonical"] : ["title", "description"]) {
    const seen = new Map();
    for (const page of indexable) {
      if (!page[field]) continue;
      if (seen.has(page[field]))
        siteWarn(
          `site.duplicate-${field}`,
          `${page.path} and ${seen.get(page[field])} share the same ${field}.`,
        );
      else seen.set(page[field], page.path);
    }
  }
  for (const entity of entities.values()) {
    entity.consistent = entity.versions.size === 1;
    if (!entity.consistent) {
      const variants = [...entity.versions.values()].map((paths) => paths.join(", ")).join(" | ");
      siteWarn(
        "site.entity-inconsistent",
        `${entity.types.join("/")} ${entity.id} differs between pages: ${variants}.`,
      );
    }
  }

  // ---- robots.txt ----
  const robotsText = await readInside(join(root, "robots.txt")).catch(() => null);
  const sitemapLines = robotsText
    ? [...robotsText.matchAll(/^Sitemap:\s*(\S+)\s*$/gim)].map((match) => match[1])
    : [];
  if (robotsText === null) {
    if (required.has("robots"))
      siteReport("robots.missing", "robots.txt is missing.", "robots.txt");
  } else {
    if (strict) {
      if (!/^User-Agent:\s*\*\s*$/im.test(robotsText))
        siteReport(
          "robots.agent",
          "robots.txt should address every crawler (User-Agent: *).",
          "robots.txt",
        );
      if (!/^Allow:\s*\/\s*$/m.test(robotsText))
        siteReport("robots.allow", "robots.txt should allow the whole site.", "robots.txt");
    }
    if (strict ? /^Disallow:\s*\/\s*$/m.test(robotsText) : blocksEverything(robotsText))
      siteReport("robots.blocked", "robots.txt blocks the whole site.", "robots.txt");
    if (strict) {
      if (sitemapLines.length !== 1 || sitemapLines[0] !== `${origin}/sitemap.xml`) {
        siteReport(
          "robots.sitemap",
          `robots.txt should point to ${origin}/sitemap.xml.`,
          "robots.txt",
        );
      }
    } else {
      for (const line of sitemapLines) {
        let absolute = true;
        try {
          new URL(line);
        } catch {
          absolute = false;
        }
        if (!absolute)
          siteReport("robots.sitemap", `Sitemap ${line} is not an absolute URL.`, "robots.txt");
        else if (sameOrigin(line) && !(await resolves(line)))
          siteReport("robots.sitemap", `Sitemap ${line} is not in the build.`, "robots.txt");
      }
      if (required.has("sitemap") && sitemapLines.length === 0)
        siteWarn("robots.sitemap", "robots.txt does not list the sitemap.", "robots.txt");
    }
  }

  // ---- Sitemaps ----
  const sitemap = { urls: [], files: [] };
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let sitemapSources = [`${origin}/sitemap.xml`];
  if (!strict) {
    const listed = sitemapLines.filter(sameOrigin);
    sitemapSources = listed.length
      ? listed
      : [`${origin}/sitemap.xml`, `${origin}/sitemap-index.xml`, `${origin}/sitemap_index.xml`];
  }
  const sitemapFiles = [];
  for (const url of sitemapSources) {
    const file = await locate(new URL(url).pathname);
    if (file) {
      sitemapFiles.push({ url, file });
      if (!strict && sitemapLines.length === 0) break;
    }
  }
  if (sitemapFiles.length === 0) {
    if (required.has("sitemap"))
      siteReport("sitemap.missing", "sitemap.xml is missing.", "sitemap.xml");
  }
  const queue = [...sitemapFiles];
  const readSitemaps = new Set();
  while (queue.length) {
    const { file } = queue.shift();
    if (readSitemaps.has(file)) continue;
    readSitemaps.add(file);
    const name = relative(root, file).split(sep).join("/");
    sitemap.files.push(name);
    const xml = await readFile(file, "utf8");
    if (strict && !xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
      siteReport("sitemap.xml", `${name} should start with the XML declaration.`, name);
    if (!xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'))
      siteReport("sitemap.namespace", `${name} is missing the sitemap namespace.`, name);
    if (
      xml.includes("<image:") &&
      !xml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')
    )
      siteReport("sitemap.namespace", `${name} uses images without the image namespace.`, name);
    if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(xml))
      siteReport("sitemap.escape", `${name} has an unescaped &.`, name);

    // A sitemap index lists other sitemaps.
    if (/<sitemapindex[\s>]/.test(xml)) {
      if (strict) siteReport("sitemap.index", `${name} is a sitemap index; use one sitemap.`, name);
      for (const [, child] of xml.matchAll(
        /<sitemap>[\s\S]*?<loc>([^<]*)<\/loc>[\s\S]*?<\/sitemap>/g,
      )) {
        const childFile = sameOrigin(child) ? await locate(new URL(child).pathname) : null;
        if (!childFile)
          siteReport("sitemap.missing", `${name} lists ${child}, which is not in the build.`, name);
        else queue.push({ url: child, file: childFile });
      }
      continue;
    }

    for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const loc = (block.match(/<loc>([^<]*)<\/loc>/)?.[1] ?? "").trim();
      const lastmod = (block.match(/<lastmod>([^<]*)<\/lastmod>/)?.[1] ?? "").trim();
      const images = [...block.matchAll(/<image:loc>([^<]*)<\/image:loc>/g)].map((match) =>
        match[1].trim(),
      );
      sitemap.urls.push({ loc, lastmod, images });
      let page = indexable.find((candidate) => candidate.url === loc);
      if (!page && !strict && sameOrigin(loc)) {
        const target = await locate(new URL(loc).pathname);
        const matched = pages.find((candidate) => join(root, candidate.file) === target);
        if (matched && !matched.indexable) {
          siteReport("sitemap.noindex", `${loc} is listed but marked noindex.`, name);
          continue;
        }
        page = matched;
      }
      if (!page) {
        siteReport("sitemap.unknown-url", `${loc} is not an indexable page of this build.`, name);
        continue;
      }
      if (strict) {
        if (!ISO_DATE.test(lastmod))
          siteReport("sitemap.lastmod", `${loc} has lastmod "${lastmod}"; use YYYY-MM-DD.`, name);
        // The same day: the structured data may give a time as well (Google
        // reads its dates as DateTime), the sitemap only the day.
        else if (page.updated && lastmod !== String(page.updated).slice(0, 10))
          siteReport(
            "sitemap.lastmod",
            `${loc} lastmod ${lastmod} is not the day of its structured data's date (${page.updated}).`,
            name,
          );
      } else if (lastmod) {
        if (!W3C_DATETIME.test(lastmod))
          siteReport(
            "sitemap.lastmod",
            `${loc} has lastmod "${lastmod}", which is not a W3C date.`,
            name,
          );
        else if (lastmod.slice(0, 10) > tomorrow)
          siteWarn("sitemap.lastmod", `${loc} has lastmod ${lastmod}, in the future.`, name);
      }
      const html = readPage(await readFile(join(root, page.file), "utf8"));
      const onPage = new Set(
        html.images
          .flatMap((img) => [img.src, ...img.srcset])
          .map((src) => new URL(src, origin).href),
      );
      for (const image of images) {
        if (sameOrigin(image) && !(await resolves(image)))
          siteReport("sitemap.image", `Image ${image} is missing from the build.`, name);
        else if (strict && !onPage.has(image))
          siteReport("sitemap.image", `Image ${image} is not shown on ${loc}.`, name);
      }
    }
  }
  if (readSitemaps.size) {
    const listed = new Set(sitemap.urls.map((url) => url.loc));
    if (listed.size !== sitemap.urls.length)
      siteWarn("sitemap.duplicate", "The sitemap lists a URL twice.", "sitemap.xml");
    for (const page of indexable) {
      if (!listed.has(page.url))
        siteWarn("sitemap.missing-url", `${page.url} is not in the sitemap.`, "sitemap.xml");
    }
  }

  // ---- llms.txt ----
  const llms = await readInside(join(root, "llms.txt")).catch(() => null);
  if (llms === null) {
    if (required.has("llms")) siteReport("llms.missing", "llms.txt is missing.", "llms.txt");
  } else {
    if (!llms.startsWith("# "))
      siteWarn("llms.format", "llms.txt should start with a # heading.", "llms.txt");
    const linked = [...llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((match) => match[1]);
    for (const url of linked.filter(sameOrigin)) {
      if (!(await resolves(url)))
        siteReport(
          "llms.broken",
          `llms.txt links to ${url}, which is not in the build.`,
          "llms.txt",
        );
    }
    if (strict || required.has("llms")) {
      for (const page of indexable) {
        if (!linked.includes(page.url))
          siteWarn("llms.missing-page", `llms.txt does not list ${page.url}.`, "llms.txt");
      }
    }
  }

  // ---- Site icons ----
  // Browsers and crawlers ask for /favicon.ico whatever the page links to; Google
  // shows the site icon in results and needs it square, at least 48 px (or SVG).
  if (await fileInside(fileFor("/favicon.ico"))) {
    const favicon = await imageSize(fileFor("/favicon.ico"));
    if (favicon && (favicon.width !== favicon.height || favicon.width < 48))
      siteReport("icon.favicon", "/favicon.ico must be square and at least 48 px.", "icons");
  } else if (required.has("favicon")) {
    siteReport("icon.favicon", "/favicon.ico is missing.", "icons");
  }
  if (strict) {
    const appleIcon = (await fileInside(fileFor("/apple-icon.png")))
      ? await imageSize(fileFor("/apple-icon.png"))
      : null;
    if (!appleIcon || appleIcon.width !== 180 || appleIcon.height !== 180)
      siteReport("icon.apple", "/apple-icon.png must be a 180 x 180 PNG.", "icons");
  }

  // ---- Web manifest ----
  const manifestPath = strict
    ? "/manifest.webmanifest"
    : home.manifestHrefs[0]
      ? new URL(home.manifestHrefs[0], origin).pathname
      : null;
  const manifestFile = manifestPath ? await locate(manifestPath) : null;
  const manifestText = manifestFile ? await readFile(manifestFile, "utf8").catch(() => null) : null;
  if (manifestText === null) {
    if (required.has("manifest"))
      siteReport(
        "manifest.missing",
        strict
          ? "manifest.webmanifest is missing."
          : "No web manifest is linked from the home page.",
        "manifest",
      );
  } else {
    try {
      const manifest = JSON.parse(manifestText);
      for (const key of ["name", "short_name", "start_url", "display"]) {
        if (!manifest[key]) siteWarn("manifest.field", `manifest is missing ${key}.`, "manifest");
      }
      const declared = new Set();
      for (const icon of manifest.icons ?? []) {
        if (!(await resolves(new URL(icon.src, new URL(manifestPath, origin)).href))) {
          siteReport("manifest.icon", `Manifest icon ${icon.src} is missing.`, "manifest");
          continue;
        }
        // The declared size must be the real one, or browsers scale the wrong file.
        const size = await imageAt(new URL(icon.src, new URL(manifestPath, origin)).href);
        if (
          size &&
          icon.sizes &&
          icon.sizes !== "any" &&
          icon.sizes !== `${size.width}x${size.height}`
        ) {
          siteReport(
            "manifest.icon-size",
            `Manifest icon ${icon.src} says ${icon.sizes} but is ${size.width}x${size.height}.`,
            "manifest",
          );
        }
        for (const purpose of (icon.purpose ?? "any").split(/\s+/))
          declared.add(`${purpose} ${icon.sizes}`);
      }
      // Installable on Android: 192 and 512 px icons, and (strict) one Android may crop.
      const needed = strict
        ? ["any 192x192", "any 512x512", "maskable 512x512"]
        : ["any 192x192", "any 512x512"];
      for (const icon of needed) {
        if (!declared.has(icon))
          siteWarn("manifest.icon", `manifest has no ${icon} icon.`, "manifest");
      }
    } catch {
      siteReport("manifest.json", "The web manifest is not valid JSON.", "manifest");
    }
  }

  const allIssues = [...siteIssues, ...pages.flatMap((page) => page.issues)];
  return {
    origin,
    mode: settings.mode,
    vocabularyVersion,
    generatedAt: now.toISOString(),
    pages,
    site: { issues: siteIssues, sitemap, robots: robotsText, llms },
    entities: [...entities.values()].map(({ id, types, pages: seenOn, consistent }) => ({
      id,
      types,
      pages: seenOn,
      consistent,
    })),
    totals: {
      errors: allIssues.filter((issue) => issue.level === "error").length,
      warnings: allIssues.filter((issue) => issue.level === "warning").length,
      pages: indexable.length,
      errorPages: pages.length - indexable.length,
      entities: entities.size,
      types: [...new Set([...entities.values()].flatMap((entity) => entity.types))].sort(),
    },
  };
}
