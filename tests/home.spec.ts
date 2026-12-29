import { expect, test } from "@playwright/test";
import { HOME_SECTIONS, trackErrors } from "./helpers";

test.describe("home page", () => {
  test("renders the header, one h1 and every section", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");

    await expect(page).toHaveTitle("Nadeesha Medagama | Software Engineering Portfolio");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("Nadeesha");
    await expect(page.locator("h1")).toContainText("Medagama");

    for (const id of HOME_SECTIONS) {
      await expect(page.locator(`section#${id}`), `section #${id}`).toHaveCount(1);
    }
    await expect(page.locator("main#main")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("has complete search and sharing metadata", async ({ page, request }) => {
    await page.goto("/");

    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description?.length).toBeGreaterThan(70);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );

    // The sharing image exists, is a PNG, and is served with an image content type.
    const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(ogImage).toMatch(/\/og\/home\.png$/);
    const image = await request.get(new URL(ogImage!).pathname);
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toBe("image/png");
  });

  test("prints valid JSON-LD describing the person", async ({ page }) => {
    await page.goto("/");
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(raw ?? "{}");
    const types = (data["@graph"] as { "@type": string }[]).map((node) => node["@type"]);
    expect(types).toEqual(expect.arrayContaining(["WebSite", "ProfilePage", "Person"]));

    const person = data["@graph"].find((node: { "@type": string }) => node["@type"] === "Person");
    expect(person.name).toBe("Nadeesha Medagama");
    expect(person.sameAs).toEqual(
      expect.arrayContaining([
        expect.stringContaining("github.com"),
        expect.stringContaining("linkedin.com"),
        expect.stringContaining("medium.com"),
        expect.stringContaining("instagram.com"),
        expect.stringContaining("facebook.com"),
      ]),
    );

    // Google reads the page's dates as DateTime: a date alone is reported as invalid.
    const profilePage = data["@graph"].find(
      (node: { "@type": string }) => node["@type"] === "ProfilePage",
    );
    for (const date of [profilePage.dateCreated, profilePage.dateModified]) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+05:30$/);
    }
  });

  test("serves robots.txt, sitemap.xml and the web manifest", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("/projects/devchoreo/");
    expect((xml.match(/<loc>/g) ?? []).length).toBeGreaterThanOrEqual(8);

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
  });

  test("the CV link opens the CV on Google Drive in a new tab", async ({ page }) => {
    await page.goto("/");
    const cv = page.getByRole("link", { name: /^View CV/ }).first();
    await expect(cv).toHaveAttribute(
      "href",
      /^https:\/\/drive\.google\.com\/file\/d\/1f3nLzimh_N_tuHoFph6xW_oaBbeawDE2\//,
    );
    await expect(cv).toHaveAttribute("target", "_blank");
  });

  test("Ranga Technologies is mentioned only in the Experience section", async ({ page }) => {
    await page.goto("/");
    const mentionedElsewhere = await page.evaluate(() => {
      const copy = document.body.cloneNode(true) as HTMLElement;
      copy.querySelector("#experience")?.remove();
      copy.querySelectorAll("script").forEach((script) => script.remove());
      return /Ranga Technologies|PineGen/.test(copy.textContent ?? "");
    });
    expect(mentionedElsewhere).toBe(false);
    await expect(page.locator("#experience")).toContainText("Ranga Technologies");
    await expect(page.locator("#experience")).toContainText("Nov – Dec 2026");
  });

  test("Experience shows WSO2 as 01 and Ranga Technologies as 02", async ({ page }) => {
    await page.goto("/");
    const roles = page.locator("#experience [data-beat]");
    await expect(roles.nth(0)).toHaveText(/^01.*WSO2 LLC/);
    await expect(roles.nth(1)).toHaveText(/^02.*Ranga Technologies/);
  });

  // The words of a title rise from behind a clip edge, which must never cut the
  // letters themselves: the tails of g, p and y, or the right side of s and e.
  // Without JavaScript the words are at rest and there is no 3D scene to load.
  test.describe("chapter titles", () => {
    test.use({ javaScriptEnabled: false });

    for (const view of ["immersive", "standard"]) {
      test(`show every letter whole in the ${view} view`, async ({ page }) => {
        await page.goto("/");
        // Not addStyleTag: it waits for a load event, which needs JavaScript.
        await page.evaluate((value) => {
          document.documentElement.dataset.experience = value;
          document.head.appendChild(document.createElement("style")).textContent = `
            body * { visibility: hidden }
            [data-word] { visibility: visible; text-shadow: none !important }
            .unclipped [data-words] * { overflow: visible !important; clip-path: none !important }`;
        }, view);
        const toggleClip = () =>
          page.evaluate(() => void document.documentElement.classList.toggle("unclipped"));

        const titles = await page.locator("main [data-words]").all();
        expect(titles).toHaveLength(HOME_SECTIONS.length);
        for (const title of titles) {
          await title.scrollIntoViewIfNeeded();
          const { x, y, width, height } = (await title.boundingBox())!;
          const clip = { x: x - 16, y: y - 16, width: width + 32, height: height + 32 };
          const shown = await page.screenshot({ clip });
          await toggleClip();
          const whole = await page.screenshot({ clip });
          await toggleClip();
          expect(shown.equals(whole), `"${await title.textContent()}" is not cut`).toBe(true);
        }
      });
    }
  });

  // Every panel on the page takes its colour from the theme: nothing stays dark
  // in the light theme, or light in the dark theme.
  for (const theme of ["light", "dark"] as const) {
    test(`every part of the page follows the ${theme} theme`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      for (const path of ["/", "/projects/devchoreo/", "/404/"]) {
        await page.goto(path);
        const offenders = await page.evaluate((mode) => {
          // The browser reads any colour syntax (rgb, oklab, color(srgb …)) onto a canvas pixel.
          const context = document
            .createElement("canvas")
            .getContext("2d", { willReadFrequently: true })!;
          const pixel = (colour: string) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = colour;
            context.fillRect(0, 0, 1, 1);
            return [...context.getImageData(0, 0, 1, 1).data];
          };
          const luminance = ([r = 0, g = 0, b = 0]: number[]) => {
            const [lr, lg, lb] = [r, g, b].map((value) => {
              const channel = value / 255;
              return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
          };
          const panels = document.querySelectorAll(
            "body, header, main, section, article, aside, footer, nav, figure, dl, ol, ul, li, div",
          );
          const wrong: string[] = [];
          for (const element of panels) {
            const background = getComputedStyle(element).backgroundColor;
            const rgba = pixel(background);
            if ((rgba[3] ?? 0) < 128) continue; // transparent
            // Thin accents (rules, progress bars) are not surfaces text sits on.
            const box = element.getBoundingClientRect();
            if (box.width < 12 || box.height < 12) continue;
            const light = luminance(rgba) > 0.5;
            if (light !== (mode === "light")) {
              wrong.push(`${element.tagName.toLowerCase()}.${element.className} ${background}`);
            }
          }
          return wrong;
        }, theme);
        expect(offenders, path).toEqual([]);
      }
    });
  }
});
