import { expect, test } from "@playwright/test";

/**
 * The preview server (scripts/serve.mjs) runs the end-to-end tests and local
 * previews. It must not send visitors to another site, must survive bad
 * requests, and must never serve files outside out/.
 */
test.describe("preview server", () => {
  test.skip(({ isMobile }) => isMobile, "HTTP checks only");

  test("the trailing-slash redirect stays on this site", async ({ request }) => {
    for (const path of ["/%2F%2Fevil", "/%5C%5Cevil", "/%2F%2Fevil.example", "/%2F/evil"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      // Paths with a file extension are not redirected at all (404); any redirect
      // must point at a path on this site, never "//host" or "/\\host".
      if (response.status() >= 300 && response.status() < 400) {
        expect(response.headers().location ?? "", path).toMatch(/^\/[^/\\]/);
      } else {
        expect(response.status(), path).toBe(404);
      }
    }
    expect((await request.get("/%2F%2Fevil", { maxRedirects: 0 })).status()).toBe(308);
  });

  test("a line break in the path cannot add headers or stop the server", async ({ request }) => {
    const response = await request.get("/a%0d%0aSet-Cookie:%20x=1", { maxRedirects: 0 });
    expect(response.headers()["set-cookie"]).toBeUndefined();
    expect((await request.get("/")).status()).toBe(200);
  });

  test("files outside out/ are never served", async ({ request }) => {
    for (const path of ["/..%2Fpackage.json", "/..%2F..%2Fpackage.json", "/%2E%2E/package.json"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).not.toBe(200);
      expect(await response.text(), path).not.toContain('"devDependencies"');
    }
  });
});
