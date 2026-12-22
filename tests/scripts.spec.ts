import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { CONTENT_SECURITY_POLICY } from "../scripts/security-headers.mjs";
import { themeScript } from "../src/lib/theme";

/**
 * The Content-Security-Policy allows inline scripts ('unsafe-inline'), because
 * a Next.js static export inlines its page data and the theme script must run
 * before first paint. These tests make sure that stays safe: every script in
 * the build is one Next.js or this site wrote, only same-origin script files
 * load, and the HTML has no other way to run code.
 */
function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

const parsesAsJson = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/** The only inline scripts allowed: the theme script and Next.js's data and chunk lists. */
function allowedInline(body: string): boolean {
  if (body === themeScript) return true;
  if (body === "(self.__next_f=self.__next_f||[]).push([0])") return true;
  const data = body.match(/^self\.__next_f\.push\(([\s\S]*)\)$/);
  if (data) return parsesAsJson(data[1] ?? "");
  const chunks = body.match(
    /^\(globalThis\["TURBOPACK"\] \|\| \(globalThis\["TURBOPACK"\] = \[\]\)\)\.push\(([\s\S]*)\);$/,
  );
  const list = chunks?.[1];
  if (list !== undefined && parsesAsJson(list)) {
    const { otherChunks = [] } = JSON.parse(list) as { otherChunks?: string[] };
    return otherChunks.every((chunk) => /^static\/chunks\/[\w.-]+\.js$/.test(chunk));
  }
  return false;
}

test.describe("scripts in the build", () => {
  test.skip(({ isMobile }) => isMobile, "file-based checks");

  const pages = htmlFiles("out").map((file) => ({ file, html: readFileSync(file, "utf8") }));

  test("the build has pages to check", () => {
    expect(pages.length).toBeGreaterThan(5);
  });

  test("every script is same-origin, or an inline script Next.js or this site wrote", () => {
    const unexpected: string[] = [];
    for (const { file, html } of pages) {
      for (const [, attributes = "", body = ""] of html.matchAll(
        /<script\b([^>]*)>([\s\S]*?)<\/script>/g,
      )) {
        const src = attributes.match(/\bsrc="([^"]*)"/)?.[1];
        if (src !== undefined) {
          if (!/^\/_next\/static\/chunks\/[\w.-]+\.js$/.test(src))
            unexpected.push(`${file}: src ${src}`);
          continue;
        }
        const type = attributes.match(/\btype="([^"]*)"/)?.[1];
        if (type === "application/ld+json") {
          // Data, not code; "<" is escaped so it cannot close the script early.
          if (body.includes("<")) unexpected.push(`${file}: unescaped < in JSON-LD`);
          continue;
        }
        if (!allowedInline(body)) unexpected.push(`${file}: inline ${body.slice(0, 80)}`);
      }
    }
    expect(unexpected).toEqual([]);
  });

  test("no inline event handlers, javascript: URLs, frames, objects, forms or <base>", () => {
    const found: string[] = [];
    for (const { file, html } of pages) {
      const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
      for (const [tag] of markup.matchAll(/<[a-z][^>]*>/gi)) {
        if (/\son[a-z]+\s*=/i.test(tag)) found.push(`${file}: ${tag.slice(0, 80)}`);
        if (/\b(href|src|action|formaction)\s*=\s*"\s*javascript:/i.test(tag))
          found.push(`${file}: ${tag.slice(0, 80)}`);
      }
      const embeds = markup.match(/<(iframe|object|embed|base|form)\b/gi);
      if (embeds) found.push(`${file}: ${embeds.join(", ")}`);
    }
    expect(found).toEqual([]);
  });

  test("the Content-Security-Policy names no other sites", () => {
    const sources = CONTENT_SECURITY_POLICY.split(";").flatMap((directive) =>
      directive.trim().split(/\s+/).slice(1),
    );
    const allowed = ["'self'", "'none'", "'unsafe-inline'", "data:"];
    expect(sources.filter((source) => !allowed.includes(source))).toEqual([]);
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
  });
});
