/**
 * The schema and SEO dashboard: one local page that shows every page's
 * search tags, its structured data, what Google can use it for, and any
 * problem, plus the sitemap, robots.txt and llms.txt. It reads the build in
 * out/ and is never deployed.
 *
 *   npm run seo:dashboard          build first with `npm run build`
 */
import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { auditSite, LIMITS } from "./lib/audit.mjs";

const root = process.cwd();
const outDir = join(root, "out");
const reportDir = join(root, "seo-report");
const report = await auditSite({ outDir });

const escape = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const short = (id) => String(id).replace(report.origin, "");
const anchor = (path) =>
  `page-${path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home"}`;
const status = (count) =>
  count
    ? `<span class="pill bad">${count} problem${count === 1 ? "" : "s"}</span>`
    : `<span class="pill ok">Pass</span>`;
const length = (text, [min, max]) => {
  const ok = text.length >= min && text.length <= max;
  return `<span class="len ${ok ? "" : "bad"}">${text.length}/${max}</span>`;
};
const fromOut = (url) => {
  try {
    const { pathname } = new URL(url);
    return relative(reportDir, join(outDir, pathname));
  } catch {
    return "";
  }
};

const indexable = report.pages.filter((page) => page.indexable);
const errorPages = report.pages.filter((page) => !page.indexable);
const totalProblems = report.totals.errors;

const issueList = (issues) =>
  issues.length
    ? `<ul class="issues">${issues
        .map(
          (issue) =>
            `<li><code>${escape(issue.rule)}</code> <span class="at">${escape(issue.at)}</span> ${escape(issue.message)}</li>`,
        )
        .join("")}</ul>`
    : `<p class="none">No problems.</p>`;

const pageRows = indexable
  .map(
    (page) => `<tr>
      <td><a href="#${anchor(page.path)}">${escape(page.path)}</a></td>
      <td>${escape(page.title)} ${length(page.title, LIMITS.title)}</td>
      <td>${length(page.description, LIMITS.description)}</td>
      <td>${page.features.map((feature) => `<span class="tag">${escape(feature)}</span>`).join(" ")}</td>
      <td class="num">${page.nodes.length}</td>
      <td>${status(page.issues.length)}</td>
    </tr>`,
  )
  .join("");

const entityRows = report.entities
  .sort((a, b) => b.pages.length - a.pages.length || a.id.localeCompare(b.id))
  .map(
    (entity) => `<tr>
      <td><code>${escape(short(entity.id))}</code></td>
      <td>${escape(entity.types.join(", "))}</td>
      <td class="num">${entity.pages.length}</td>
      <td>${entity.pages.length > 1 ? (entity.consistent ? `<span class="pill ok">Identical</span>` : `<span class="pill bad">Differs</span>`) : `<span class="muted">One page</span>`}</td>
    </tr>`,
  )
  .join("");

const sitemapRows = report.site.sitemap.urls
  .map(
    (url) =>
      `<tr><td>${escape(short(url.loc))}</td><td>${escape(url.lastmod)}</td><td>${url.images
        .map((image) => `<code>${escape(short(image))}</code>`)
        .join("<br>")}</td></tr>`,
  )
  .join("");

const pageDetails = indexable
  .map((page) => {
    const encoded = encodeURIComponent(page.url);
    return `<section class="card" id="${anchor(page.path)}">
      <header class="card-head">
        <div><h3>${escape(page.path)}</h3><p class="muted">${escape(page.title)}</p></div>
        ${status(page.issues.length)}
      </header>
      <div class="grid">
        <dl>
          <dt>Canonical</dt><dd><code>${escape(page.canonical)}</code></dd>
          <dt>Description ${length(page.description, LIMITS.description)}</dt><dd>${escape(page.description)}</dd>
          <dt>Robots</dt><dd><code>${escape(page.robots)}</code></dd>
          <dt>Google features</dt><dd>${page.features.map((feature) => `<span class="tag">${escape(feature)}</span>`).join(" ") || "None"}</dd>
          <dt>Entities</dt><dd>${page.nodes.map((node) => `<span class="tag plain">${escape(node.types.join("/"))} <code>${escape(node.id ? short(node.id).replace(/^.*#/, "#") : "no @id")}</code></span>`).join(" ")}</dd>
          <dt>Test once live</dt><dd>
            <a href="https://search.google.com/test/rich-results?url=${encoded}" target="_blank" rel="noopener">Rich Results Test</a> ·
            <a href="https://validator.schema.org/#url=${encoded}" target="_blank" rel="noopener">Schema Markup Validator</a></dd>
        </dl>
        <figure><img src="${escape(fromOut(page.image))}" alt="Sharing card for ${escape(page.path)}" width="600" height="315"><figcaption>Sharing card</figcaption></figure>
      </div>
      <h4>Problems</h4>
      ${issueList(page.issues)}
      <details><summary>Structured data (JSON-LD)</summary><pre>${escape(JSON.stringify(page.jsonLd, null, 2))}</pre></details>
    </section>`;
  })
  .join("");

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Schema and SEO dashboard</title>
<style>
  :root { --bg:#f6f8fb; --surface:#fff; --sunken:#eef2f7; --fg:#0e1a2b; --muted:#4a5870; --rule:#e2e7ef; --accent:#1e46c2; --soft:#e8eefc; --ok:#126b3a; --ok-bg:#e3f4ea; --bad:#b42318; --bad-bg:#fdecea; color-scheme: light dark; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0b1222; --surface:#111b2e; --sunken:#0e1729; --fg:#e7ecf4; --muted:#9aa7bc; --rule:#1f2b43; --accent:#8aacff; --soft:#16244a; --ok:#7fd7a3; --ok-bg:#12301f; --bad:#ff9b8f; --bad-bg:#3a1512; } }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font:15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 72rem; margin: 0 auto; padding: 2.5rem clamp(1rem, 4vw, 2.5rem) 4rem; }
  h1 { font-size: 1.9rem; letter-spacing: -0.02em; margin: 0 0 .25rem; }
  h2 { font-size: 1.3rem; margin: 2.75rem 0 1rem; }
  h3 { font-size: 1.1rem; margin: 0; }
  h4 { font-size: .95rem; margin: 1.25rem 0 .5rem; }
  a { color: var(--accent); }
  code, pre { font: 12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .muted, .at { color: var(--muted); }
  .head { display:flex; flex-wrap:wrap; gap:1rem; justify-content:space-between; align-items:flex-start; }
  .stats { display:grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: .75rem; margin-top: 1.5rem; }
  .stat, .card, .table { background:var(--surface); border:1px solid var(--rule); border-radius: 14px; }
  .stat { padding: 1rem 1.1rem; } .stat b { display:block; font-size: 1.6rem; } .stat span { color: var(--muted); font-size: .85rem; }
  .table { overflow-x:auto; } table { width:100%; border-collapse: collapse; }
  th, td { text-align:left; padding: .6rem .9rem; border-bottom: 1px solid var(--rule); vertical-align: top; }
  th { background: var(--sunken); font-size: .8rem; color: var(--muted); font-weight: 600; } tr:last-child td { border-bottom: 0; }
  td.num { text-align:right; font-variant-numeric: tabular-nums; }
  .pill { display:inline-block; padding: .1rem .6rem; border-radius: 99px; font-size: .8rem; font-weight: 600; white-space: nowrap; }
  .pill.ok { background: var(--ok-bg); color: var(--ok); } .pill.bad { background: var(--bad-bg); color: var(--bad); }
  .pill.big { font-size: 1rem; padding: .35rem .9rem; }
  .tag { display:inline-block; margin: 0 .25rem .25rem 0; padding: .05rem .5rem; border-radius: 6px; background: var(--soft); color: var(--accent); font-size: .8rem; font-weight: 600; }
  .tag.plain { background: var(--sunken); color: var(--fg); font-weight: 500; }
  .len { color: var(--muted); font-size: .75rem; margin-left: .35rem; } .len.bad { color: var(--bad); font-weight: 700; }
  .card { padding: 1.25rem 1.4rem; margin-bottom: 1rem; }
  .card-head { display:flex; justify-content:space-between; gap: 1rem; align-items:flex-start; margin-bottom: 1rem; }
  .card-head p { margin: .2rem 0 0; }
  .grid { display:grid; grid-template-columns: minmax(0, 1fr) 18rem; gap: 1.5rem; } @media (max-width: 52rem) { .grid { grid-template-columns: 1fr; } }
  dl { margin: 0; display:grid; grid-template-columns: 9rem minmax(0,1fr); gap: .45rem 1rem; } dt { color: var(--muted); font-size: .85rem; } dd { margin: 0; overflow-wrap: anywhere; }
  figure { margin: 0; } figure img { width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--rule); } figcaption { color: var(--muted); font-size: .8rem; margin-top: .35rem; }
  .issues { margin: 0; padding-left: 1.1rem; } .issues li { margin-bottom: .35rem; } .issues code { color: var(--bad); }
  .none { color: var(--ok); margin: 0; font-weight: 600; }
  details { margin-top: 1rem; } summary { cursor: pointer; font-weight: 600; color: var(--accent); }
  pre { background: var(--sunken); border: 1px solid var(--rule); border-radius: 10px; padding: 1rem; overflow: auto; max-height: 32rem; }
  .manage td:first-child { white-space: nowrap; font-weight: 600; }
</style>
</head>
<body>
<main>
  <div class="head">
    <div>
      <h1>Schema and SEO dashboard</h1>
      <p class="muted">${escape(report.origin)} · schema.org ${escape(report.vocabularyVersion)} · generated ${escape(new Date(report.generatedAt).toLocaleString("en-GB"))}</p>
    </div>
    ${totalProblems ? `<span class="pill bad big">${totalProblems} problem${totalProblems === 1 ? "" : "s"}</span>` : `<span class="pill ok big">All checks pass</span>`}
  </div>

  <div class="stats">
    <div class="stat"><b>${report.totals.pages}</b><span>indexable pages</span></div>
    <div class="stat"><b>${report.totals.entities}</b><span>schema.org entities</span></div>
    <div class="stat"><b>${report.totals.types.length}</b><span>types: ${escape(report.totals.types.join(", "))}</span></div>
    <div class="stat"><b>${totalProblems}</b><span>problems</span></div>
  </div>

  <h2>Where to change things</h2>
  <div class="table"><table class="manage">
    <tr><th>To change</th><th>Edit</th></tr>
    <tr><td>A page's search description, or its dates</td><td><code>src/content/seo.ts</code> (set <code>updated</code> to today when a page changes)</td></tr>
    <tr><td>Names, roles, skills, projects</td><td>The content files in <code>src/content/</code>; the schemas update with them</td></tr>
    <tr><td>Which pages exist, titles, images</td><td><code>src/lib/seo/pages.ts</code> (the registry)</td></tr>
    <tr><td>The schema for each page type</td><td><code>src/lib/seo/schema.ts</code></td></tr>
    <tr><td>Head tags (Open Graph, robots)</td><td><code>src/lib/seo/metadata.ts</code></td></tr>
    <tr><td>The rules checked here</td><td><code>scripts/seo/lib/</code>; refresh the schema.org vocabulary with <code>npm run seo:vocabulary</code></td></tr>
    <tr><td>Search Console / Bing ownership</td><td>Vercel environment variables <code>GOOGLE_SITE_VERIFICATION</code>, <code>BING_SITE_VERIFICATION</code></td></tr>
  </table></div>

  <h2>Pages</h2>
  <div class="table"><table>
    <tr><th>Page</th><th>Title</th><th>Description</th><th>Google features</th><th>Entities</th><th>Status</th></tr>
    ${pageRows}
    <tr><td>Error pages (${errorPages.length})</td><td class="muted">noindex, no canonical, no structured data</td><td></td><td></td><td></td><td>${status(errorPages.reduce((sum, page) => sum + page.issues.length, 0))}</td></tr>
  </table></div>

  <h2>Entities</h2>
  <p class="muted">Entities that appear on several pages must be identical everywhere, so search engines see one consistent person and site.</p>
  <div class="table"><table>
    <tr><th>@id</th><th>Type</th><th>Pages</th><th>Consistency</th></tr>
    ${entityRows}
  </table></div>

  <h2>Site files</h2>
  ${issueList(report.site.issues)}
  <h4>sitemap.xml</h4>
  <div class="table"><table><tr><th>URL</th><th>Last modified</th><th>Images</th></tr>${sitemapRows}</table></div>
  <details><summary>robots.txt</summary><pre>${escape(report.site.robots)}</pre></details>
  <details><summary>llms.txt</summary><pre>${escape(report.site.llms)}</pre></details>

  <h2>Page details</h2>
  ${pageDetails}
</main>
</body>
</html>
`;

await mkdir(reportDir, { recursive: true });
const file = join(reportDir, "index.html");
await writeFile(file, html);
console.log(
  `Dashboard written to ${file} (${totalProblems} problem${totalProblems === 1 ? "" : "s"}).`,
);
if (process.argv.includes("--open")) {
  const opener =
    process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
  execFile(opener, [file], () => {});
}
