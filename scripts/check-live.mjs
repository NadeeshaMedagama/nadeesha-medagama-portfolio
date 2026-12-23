/**
 * Checks a running copy of the site over HTTP: the production site after
 * Vercel deploys it, or the local preview.
 *
 *   node scripts/check-live.mjs https://nadeesha-medagama.vercel.app
 *   node scripts/check-live.mjs http://localhost:4173          (npm run preview first)
 *
 * Options:
 *   --site-url <origin>  the address canonical URLs must use (default: the
 *                        home page's canonical origin)
 *   --wait <seconds>     keep retrying the home page this long before failing (default 0)
 *
 * It checks every page in the sitemap (status, HTML, canonical URL, one JSON-LD
 * graph that parses, not marked noindex), the security headers (exactly those in
 * scripts/security-headers.mjs; over https with HSTS), the cache rules, the
 * trailing-slash redirect, the 404 page, robots.txt, llms.txt, the manifest and
 * the favicon. Cache rules and the contact function (/api/contact, read-only)
 * are checked over https only. Needs no packages, so CI runs it without npm ci.
 */
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { CACHE_HEADERS, localHeaders, SECURITY_HEADERS } from "./security-headers.mjs";

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    "site-url": { type: "string" },
    wait: { type: "string", default: "0" },
  },
});
const base = (positionals[0] ?? "").replace(/\/+$/, "");
if (!/^https?:\/\/[^/]+$/.test(base)) {
  console.error("Usage: node scripts/check-live.mjs <origin> [--site-url <origin>] [--wait <s>]");
  process.exit(2);
}

// Messages quote what the server sent. Line breaks and control characters become
// spaces, so a response can never start a line of its own (in GitHub Actions a
// line starting with "::" is a workflow command).
const clean = (text) =>
  String(text ?? "").replace(/[\u0000-\u0008\u000a-\u001f\u007f-\u009f\u2028\u2029]/g, " ");
const escapeData = (text) =>
  String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

const results = [];
const pass = (message) => results.push({ ok: true, message: clean(message) });
const fail = (message) => results.push({ ok: false, message: clean(message) });
const check = (condition, message, detail = "") =>
  condition ? pass(message) : fail(detail ? `${message}: ${detail}` : message);

async function get(path, { redirect = "manual" } = {}) {
  const url = path.startsWith("http") ? path : `${base}${path}`;
  const response = await fetch(url, {
    redirect,
    headers: { "user-agent": "portfolio-live-check" },
  });
  const body = await response.text();
  return { status: response.status, headers: response.headers, body, url };
}

const attribute = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const tags = (html, name, pattern) =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))]
    .map(([tag]) => tag)
    .filter((tag) => pattern.test(tag));

// ---- Wait for the site ----
const deadline = Date.now() + Number(args.wait) * 1000;
let home;
for (;;) {
  try {
    home = await get("/");
    if (home.status === 200) break;
  } catch {
    home = null;
  }
  if (Date.now() >= deadline) break;
  await new Promise((done) => setTimeout(done, 5000));
}
if (!home || home.status !== 200) {
  console.error(`${base}/ did not load (status ${home?.status ?? "no response"}).`);
  if (process.env.GITHUB_ACTIONS === "true") {
    console.log(`::error title=Live check::${escapeData(`${base}/ did not load.`)}`);
  }
  process.exit(1);
}

// ---- The address pages must use ----
const homeCanonical = attribute(tags(home.body, "link", /\brel="canonical"/)[0] ?? "", "href");
const siteUrl = (
  args["site-url"] ?? (homeCanonical ? new URL(homeCanonical).origin : base)
).replace(/\/+$/, "");
check(
  homeCanonical === `${siteUrl}/`,
  "home page canonical",
  `${homeCanonical} is not ${siteUrl}/`,
);
const toBase = (url) => (url.startsWith(siteUrl) ? `${base}${url.slice(siteUrl.length)}` : url);

// ---- Security headers ----
const expected = base.startsWith("https://") ? SECURITY_HEADERS : localHeaders();
for (const [name, value] of Object.entries(expected)) {
  const actual = home.headers.get(name);
  check(actual === value, `header ${name}`, `got ${JSON.stringify(actual)}`);
}
if (!base.startsWith("https://")) {
  check(!home.headers.get("strict-transport-security"), "no HSTS over plain http");
}
check(
  /^text\/html/.test(home.headers.get("content-type") ?? ""),
  "home page is HTML",
  home.headers.get("content-type") ?? "no content-type",
);

// ---- Cache rules (production only: the local preview sends no-store on purpose) ----
for (const { source, value } of base.startsWith("https://") ? CACHE_HEADERS : []) {
  const prefix = source.replace("(.*)", "");
  const asset = home.body.match(
    new RegExp(`["'(](${prefix.replace(/\//g, "\\/")}[^"'()\\s,]+)`),
  )?.[1];
  if (!asset) {
    fail(`cache ${prefix}: no ${prefix} file linked from the home page`);
    continue;
  }
  const response = await get(asset.replace(/&amp;/g, "&"));
  check(response.status === 200, `${asset} loads`, `status ${response.status}`);
  check(
    response.headers.get("cache-control") === value,
    `cache ${prefix}`,
    `got ${JSON.stringify(response.headers.get("cache-control"))}`,
  );
}

// ---- robots.txt and the sitemap ----
const robots = await get("/robots.txt");
check(robots.status === 200, "robots.txt loads", `status ${robots.status}`);
check(robots.body.includes(`Sitemap: ${siteUrl}/sitemap.xml`), "robots.txt lists the sitemap");
check(!/^Disallow:\s*\/\s*$/m.test(robots.body), "robots.txt does not block the site");

const sitemap = await get("/sitemap.xml");
check(sitemap.status === 200, "sitemap.xml loads", `status ${sitemap.status}`);
check(
  /xml/.test(sitemap.headers.get("content-type") ?? ""),
  "sitemap.xml is XML",
  sitemap.headers.get("content-type") ?? "no content-type",
);
const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
check(locs.length > 0, "sitemap lists pages");

// ---- Every page in the sitemap ----
for (const loc of locs) {
  if (!loc.startsWith(`${siteUrl}/`)) {
    fail(`${loc} is not on ${siteUrl}`);
    continue;
  }
  const page = await get(toBase(loc));
  const path = loc.slice(siteUrl.length);
  if (page.status !== 200) {
    fail(`${path} returned ${page.status}`);
    continue;
  }
  const canonical = attribute(tags(page.body, "link", /\brel="canonical"/)[0] ?? "", "href");
  const robotsMeta = tags(page.body, "meta", /\bname="robots"/).map((tag) =>
    attribute(tag, "content"),
  );
  const scripts = [
    ...page.body.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((match) => match[1]);
  let parses = scripts.length === 1;
  try {
    if (parses) JSON.parse(scripts[0]);
  } catch {
    parses = false;
  }
  const problems = [
    canonical === loc ? "" : `canonical is ${canonical ?? "missing"}`,
    parses ? "" : `${scripts.length} JSON-LD scripts, expected one that parses`,
    robotsMeta.some((value) => /noindex/.test(value ?? "")) ? "marked noindex" : "",
    /noindex/.test(page.headers.get("x-robots-tag") ?? "") ? "X-Robots-Tag noindex" : "",
  ].filter(Boolean);
  check(problems.length === 0, `${path} page`, problems.join(", "));
}

// ---- Trailing slash, 404 and site files ----
const deep = locs
  .filter((loc) => loc.startsWith(`${siteUrl}/`))
  .map((loc) => loc.slice(siteUrl.length))
  .find((path) => path.length > 1);
if (deep) {
  const bare = deep.replace(/\/$/, "");
  const response = await get(bare);
  const location = response.headers.get("location") ?? "";
  check(
    [301, 308].includes(response.status) && location.replace(base, "").endsWith(deep),
    `${bare} redirects to ${deep}`,
    `status ${response.status}, location ${JSON.stringify(location)}`,
  );
}
const missing = await get(`/no-such-page-${Date.now()}/`);
check(missing.status === 404, "missing pages return 404", `status ${missing.status}`);
check(/<h1\b/.test(missing.body), "the 404 page has content");

// ---- The contact form's function (deployments only: local previews have no /api) ----
// Read-only: asks for the public Turnstile site key and never sends a message.
if (base.startsWith("https://")) {
  const contact = await get("/api/contact");
  let siteKey = null;
  try {
    siteKey = JSON.parse(contact.body).siteKey;
  } catch {}
  check(
    contact.status === 200 && typeof siteKey === "string" && siteKey.length > 0,
    "/api/contact is set up and gives the form its spam-check key",
    contact.status === 503
      ? "503: set the contact variables in Vercel (README, Contact form)"
      : `status ${contact.status}`,
  );
}

for (const [path, type] of [
  ["/llms.txt", /^text\/plain/],
  ["/manifest.webmanifest", /^application\/manifest\+json/],
  ["/favicon.ico", /^image\//],
  ["/icon.svg", /^image\/svg\+xml/],
  ["/apple-icon.png", /^image\/png/],
]) {
  const response = await get(path);
  const contentType = response.headers.get("content-type") ?? "";
  check(
    response.status === 200 && type.test(contentType),
    `${path}`,
    `status ${response.status}, ${contentType || "no content-type"}`,
  );
}

// ---- Report ----
const failures = results.filter((result) => !result.ok);
console.log(`\nLive check  ${base}  (canonical ${siteUrl})\n`);
for (const result of results) console.log(`  ${result.ok ? "ok  " : "FAIL"}  ${result.message}`);
console.log(
  `\n${failures.length ? `${failures.length} of ${results.length} checks failed.` : `All ${results.length} checks passed.`}\n`,
);
if (process.env.GITHUB_ACTIONS === "true") {
  for (const failure of failures) {
    console.log(`::error title=Live check::${escapeData(failure.message)}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      `## Live check of ${base}: ${failures.length ? `❌ ${failures.length} failed` : `✅ all ${results.length} passed`}`,
      "",
      ...failures.map(
        (failure) => `- ❌ ${failure.message.replace(/</g, "&lt;").replace(/>/g, "&gt;")}`,
      ),
      `- ${locs.length} pages from the sitemap, headers, cache rules, redirects, 404, site files and the contact function`,
      "",
    ];
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
  }
}
process.exit(failures.length ? 1 : 0);
