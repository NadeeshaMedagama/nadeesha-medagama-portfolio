import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/**
 * The code is MIT licensed (LICENSE.md); the personal content is not (NOTICE.md).
 * GitHub reads the license from the one license file at the root (and labels the
 * Docker images from it), so there must be exactly one, and every file that
 * names the license must agree with it.
 */
test.describe("license", () => {
  test.skip(({ isMobile }) => isMobile, "file-based checks");

  test("LICENSE.md is the only license file, with the MIT text", () => {
    const licenseFiles = readdirSync(".").filter((name) =>
      /^(un)?licen[cs]e|^copying|^copyright/i.test(name),
    );
    expect(licenseFiles).toEqual(["LICENSE.md"]);

    const text = readFileSync("LICENSE.md", "utf8");
    const words = text.replace(/\s+/g, " ");
    expect(text).toMatch(/^# MIT License\n\nCopyright \(c\) \d{4} Nadeesha Medagama\n/);
    expect(words).toContain(
      "Permission is hereby granted, free of charge, to any person obtaining a copy of this software",
    );
    expect(words).toContain(
      "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
    );
    expect(words).toContain('THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND');
    expect(words.trim()).toMatch(/OR OTHER DEALINGS IN THE SOFTWARE\.$/);
  });

  test("the package files, README and NOTICE agree with it", () => {
    for (const file of ["package.json", "scripts/seo/package.json"]) {
      const { license } = JSON.parse(readFileSync(file, "utf8")) as { license?: string };
      expect(license, file).toBe("MIT");
    }
    expect(readFileSync("README.md", "utf8")).toContain("[MIT License](LICENSE.md)");
    expect(readFileSync("NOTICE.md", "utf8")).toContain("[LICENSE.md](LICENSE.md)");
  });
});
