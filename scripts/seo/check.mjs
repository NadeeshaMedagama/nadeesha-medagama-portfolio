/**
 * Checks a built static site for search problems.
 *
 *   npm run seo:check                      this project, strict (also runs after every build)
 *   node scripts/seo/check.mjs --mode standard --dir dist --site-url https://example.com
 *
 * Options (all optional):
 *   --dir <folder>             the built site (default: out)
 *   --site-url <origin>        the public origin pages must use (default: NEXT_PUBLIC_SITE_URL)
 *   --mode strict|standard     strict: this project's rules, every finding an error (default)
 *                              standard: invalid markup and Google requirements are errors,
 *                              recommendations are warnings
 *   --require <list>           site files that must exist: sitemap, robots, llms, manifest, favicon
 *   --social-cards true|false  check Open Graph and Twitter tags
 *   --og-image-size <WxH|any>  the exact size sharing images must have
 *   --error-pages <list>       paths of error pages, skipped as not indexable
 *   --fail-on error|warning|never
 *   --report-file <path>       also write the full report as JSON
 *
 * In GitHub Actions it also writes annotations, a job summary and the outputs
 * errors, warnings and pages. What it checks is listed in lib/audit.mjs,
 * lib/validate-jsonld.mjs and lib/google-rules.mjs.
 */
import { appendFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { auditSite, PROJECT_OPTIONS, STANDARD_OPTIONS } from "./lib/audit.mjs";

const { values: args } = parseArgs({
  options: {
    dir: { type: "string", default: "out" },
    "site-url": { type: "string" },
    mode: { type: "string", default: "strict" },
    require: { type: "string" },
    "social-cards": { type: "string" },
    "og-image-size": { type: "string" },
    "error-pages": { type: "string" },
    "fail-on": { type: "string", default: "error" },
    "report-file": { type: "string" },
  },
  strict: true,
});

const list = (value) =>
  value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
const flag = (value, name) => {
  if (!["true", "false"].includes(value)) throw new Error(`--${name} must be true or false.`);
  return value === "true";
};
const fail = (message) => {
  console.error(`SEO check: ${message}`);
  if (process.env.GITHUB_ACTIONS === "true") console.log(`::error title=SEO check::${message}`);
  process.exit(2);
};

let report;
try {
  if (!["error", "warning", "never"].includes(args["fail-on"]))
    throw new Error("--fail-on must be error, warning or never.");
  const base = args.mode === "standard" ? STANDARD_OPTIONS : PROJECT_OPTIONS;
  const options = { ...base, mode: args.mode };
  if (args.require !== undefined) options.require = list(args.require);
  if (args["social-cards"] !== undefined)
    options.socialCards = flag(args["social-cards"], "social-cards");
  if (args["og-image-size"] !== undefined) options.ogImageSize = args["og-image-size"];
  if (args["error-pages"] !== undefined) options.errorPages = list(args["error-pages"]);
  const siteUrl = args["site-url"] || process.env.NEXT_PUBLIC_SITE_URL || "";
  report = await auditSite({
    outDir: resolve(args.dir),
    expectedOrigin: siteUrl.replace(/\/+$/, "") || undefined,
    options,
  });
} catch (error) {
  fail(error.message);
}

// ---- Console ----
const color = process.stdout.isTTY || process.env.GITHUB_ACTIONS === "true";
const paint = (code) => (text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);
const [green, red, yellow, dim] = [paint(32), paint(31), paint(33), paint(2)];
const mark = (issues) =>
  issues.some((issue) => issue.level === "error")
    ? red("✗")
    : issues.length
      ? yellow("!")
      : green("✓");

console.log(
  `\nSEO check  ${report.origin}  ${dim(`(${report.mode}, schema.org ${report.vocabularyVersion})`)}\n`,
);
const indexable = report.pages.filter((page) => page.indexable);
for (const page of indexable) {
  const features = page.features.length ? page.features.join(", ") : "no rich results";
  console.log(
    `  ${mark(page.issues)} ${page.path.padEnd(32)} ${features.padEnd(30)} ${dim(`${page.nodes.length} entities`)}`,
  );
}
const skipped = report.pages.filter((page) => !page.indexable);
const skippedIssues = skipped.flatMap((page) => page.issues);
console.log(
  `  ${mark(skippedIssues)} ${`not indexed (${skipped.length})`.padEnd(32)} error pages and noindex pages`,
);
console.log(
  `  ${mark(report.site.issues)} ${"site files".padEnd(32)} sitemap, robots.txt, llms.txt, manifest, icons`,
);

const problems = [
  ...report.pages.flatMap((page) =>
    page.issues.map((issue) => ({ where: page.path, file: page.file, ...issue })),
  ),
  ...report.site.issues.map((issue) => ({ where: issue.at, file: null, ...issue })),
];
const errors = problems.filter((problem) => problem.level === "error");
const warnings = problems.filter((problem) => problem.level === "warning");
for (const [label, group, paintLevel] of [
  ["error", errors, red],
  ["warning", warnings, yellow],
]) {
  if (!group.length) continue;
  console.log(`\n${paintLevel(`${group.length} ${label}${group.length === 1 ? "" : "s"}:`)}`);
  for (const problem of group) {
    const at = problem.at !== problem.where ? dim(`${problem.at}: `) : "";
    console.log(
      `  ${paintLevel("•")} ${problem.where} ${dim(`[${problem.rule}]`)} ${at}${problem.message}`,
    );
  }
}
if (!problems.length) {
  console.log(
    `\n${green("No problems.")} ${report.totals.pages} pages, ${report.totals.entities} entities${
      report.totals.types.length ? `, types: ${report.totals.types.join(", ")}` : ""
    }.`,
  );
}
console.log("");

// ---- GitHub Actions ----
if (process.env.GITHUB_ACTIONS === "true") {
  const workspace = process.env.GITHUB_WORKSPACE || process.cwd();
  const escapeData = (text) =>
    String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  const escapeProperty = (text) => escapeData(text).replace(/:/g, "%3A").replace(/,/g, "%2C");
  const siteDir = resolve(args.dir);
  for (const problem of problems) {
    const siteFile =
      problem.file ?? (/\.(txt|xml|webmanifest)$/.test(problem.at) ? problem.at : null);
    const path = siteFile ? relative(workspace, join(siteDir, siteFile)) : "";
    const properties = [
      path && !isAbsolute(path) && !path.startsWith("..") ? `file=${escapeProperty(path)}` : "",
      `title=${escapeProperty(`SEO ${problem.rule}`)}`,
    ]
      .filter(Boolean)
      .join(",");
    const at = problem.at !== problem.where ? `${problem.at}: ` : "";
    console.log(
      `::${problem.level} ${properties}::${escapeData(`${problem.where}: ${at}${problem.message}`)}`,
    );
  }

  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `errors=${errors.length}\nwarnings=${warnings.length}\npages=${report.totals.pages}\n`,
    );
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const cell = (text) => String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");
    const status = (issues) =>
      issues.some((issue) => issue.level === "error") ? "❌" : issues.length ? "⚠️" : "✅";
    const lines = [
      `## SEO and schema check: ${errors.length ? "❌" : "✅"} ${errors.length} error${errors.length === 1 ? "" : "s"}, ${warnings.length} warning${warnings.length === 1 ? "" : "s"}`,
      "",
      `${report.origin} · ${report.mode} mode · schema.org ${report.vocabularyVersion} · ${report.totals.pages} pages · ${report.totals.entities} entities`,
      "",
      "| | Page | Google features | Entities |",
      "| --- | --- | --- | --- |",
      ...indexable.map(
        (page) =>
          `| ${status(page.issues)} | \`${cell(page.path)}\` | ${cell(page.features.join(", ") || "none")} | ${page.nodes.length} |`,
      ),
      `| ${status(report.site.issues)} | site files | | |`,
      "",
    ];
    if (problems.length) {
      lines.push("| Level | Where | Rule | Problem |", "| --- | --- | --- | --- |");
      for (const problem of [...errors, ...warnings].slice(0, 200)) {
        lines.push(
          `| ${problem.level} | \`${cell(problem.where)}\` | \`${problem.rule}\` | ${cell(problem.message)} |`,
        );
      }
      if (problems.length > 200) lines.push("", `${problems.length - 200} more in the log.`);
      lines.push("");
    }
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
  }
}

if (args["report-file"]) writeFileSync(args["report-file"], `${JSON.stringify(report, null, 2)}\n`);

const failing =
  args["fail-on"] === "never"
    ? false
    : args["fail-on"] === "warning"
      ? problems.length > 0
      : errors.length > 0;
if (failing) {
  if (!process.env.GITHUB_ACTIONS) console.log("Run npm run seo:dashboard for details.\n");
  process.exit(1);
}
