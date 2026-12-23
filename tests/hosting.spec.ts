import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { nginxConfig } from "../scripts/nginx-config.mjs";
import { CACHE_HEADERS, localHeaders, SECURITY_HEADERS } from "../scripts/security-headers.mjs";

/** vercel.json and the ignore files, checked against the single source of truth. */
test.describe("hosting configuration", () => {
  test.skip(({ isMobile }) => isMobile, "configuration files only");

  const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
    framework: string | null;
    buildCommand: string;
    outputDirectory?: string;
    trailingSlash?: boolean;
    redirects?: { source: string; destination: string; permanent?: boolean }[];
    functions?: Record<string, { maxDuration?: number }>;
    git?: { deploymentEnabled?: boolean };
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };

  test("vercel.json serves the static export plus the one contact function", () => {
    // "Other" (null): Vercel serves out/ as it is and deploys api/ as functions.
    expect(vercel.framework).toBeNull();
    expect(vercel.outputDirectory).toBe("out");
    expect(Object.keys(vercel.functions ?? {})).toEqual(["api/contact.ts"]);
    // trailingSlash: true would also redirect /api/contact to /api/contact/.
    expect(vercel.trailingSlash).toBeUndefined();
  });

  test("bare page paths redirect to their trailing-slash URL, and nothing else does", () => {
    const rule = vercel.redirects?.find((redirect) => redirect.destination === "/:path/");
    expect(rule?.permanent).toBe(true);
    // Vercel compiles "/:path(X)" to ^/(X)$ (checked with @vercel/routing-utils).
    const inner = /^\/:path\((.*)\)$/.exec(rule!.source)![1]!;
    const pattern = new RegExp(`^/(${inner})$`);
    for (const path of ["/projects/devchoreo", "/projects", "/writing/an-article"]) {
      expect(pattern.test(path), path).toBe(true);
    }
    for (const path of [
      "/",
      "/projects/devchoreo/",
      "/api/contact",
      "/api/contact/",
      "/_next/static/chunk",
      "/sitemap.xml",
      "/images/scene/hero-day-960.webp",
      "/.well-known/security.txt",
    ]) {
      expect(pattern.test(path), path).toBe(false);
    }
  });

  test("vercel.json sends exactly the production security and cache headers", () => {
    // The build runs the SEO check (postbuild), so a broken schema fails the deployment.
    expect(vercel.buildCommand).toBe("npm run build");
    const all = vercel.headers.find((rule) => rule.source === "/(.*)");
    expect(Object.fromEntries(all!.headers.map(({ key, value }) => [key, value]))).toEqual(
      SECURITY_HEADERS,
    );
    for (const { source, value } of CACHE_HEADERS) {
      const rule = vercel.headers.find((candidate) => candidate.source === source);
      expect(rule?.headers, source).toEqual([{ key: "Cache-Control", value }]);
    }
  });

  test("Vercel's GitHub connection is allowed to deploy", () => {
    // Production deploys come from Vercel's Git integration (main goes live).
    expect(vercel.git?.deploymentEnabled).not.toBe(false);
  });

  test("the Docker image's nginx sends the same headers as Vercel", () => {
    const config = nginxConfig();
    const blocks = config.split(/\n  location /).slice(1);
    expect(blocks.length).toBeGreaterThanOrEqual(CACHE_HEADERS.length + 1);
    const plain = localHeaders();
    for (const block of blocks) {
      for (const [key, value] of Object.entries(plain)) {
        if (key === "Content-Security-Policy") continue;
        expect(block, key).toContain(`add_header ${key} "${value}" always;`);
      }
      expect(block).toContain("add_header Strict-Transport-Security $hsts always;");
      expect(block).toContain("add_header Content-Security-Policy $csp always;");
    }
    // Behind an https proxy: the full production policy. Plain http: the local one.
    expect(config).toContain(`https "${SECURITY_HEADERS["Strict-Transport-Security"]}";`);
    expect(config).toContain(`https "${SECURITY_HEADERS["Content-Security-Policy"]}";`);
    expect(config).toContain(`default "${plain["Content-Security-Policy"]}";`);
    for (const { source, value } of CACHE_HEADERS) {
      const prefix = source.replace("(.*)", "");
      const block = blocks.find((candidate) => candidate.startsWith(`${prefix} {`));
      expect(block, source).toContain(`add_header Cache-Control "${value}" always;`);
    }
  });

  test("private files are never uploaded or committed", () => {
    const lines = (file: string) =>
      readFileSync(file, "utf8")
        .split("\n")
        .map((line) => line.trim());
    expect(lines(".vercelignore")).toEqual(expect.arrayContaining(["docs/", ".env", ".env.*"]));
    expect(lines(".gitignore")).toEqual(expect.arrayContaining(["docs/"]));
    expect(lines(".dockerignore")).toEqual(
      expect.arrayContaining(["docs/", ".env", ".env.*", ".vercel/", ".git/"]),
    );
  });
});
