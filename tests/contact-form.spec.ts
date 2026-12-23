import { expect, test, type Page, type Route } from "@playwright/test";
import { horizontalOverflow, needsGpu, trackErrors } from "./helpers";

/**
 * The contact form in the browser. The function (/api/contact) and Cloudflare
 * Turnstile are both stood in for, so the tests check what a visitor sees and
 * what the form sends, without sending anything. tests/contact-api.spec.ts
 * checks the function itself.
 */

const TEST_SITE_KEY = "1x00000000000000000000BB";

/** Turnstile's script, replaced: hands over a token shortly after it is rendered or reset. */
const FAKE_TURNSTILE = `
(() => {
  let next = 0;
  const widgets = new Map();
  const issue = (id) => {
    const options = widgets.get(id);
    if (!options) return;
    setTimeout(() => widgets.has(id) && options.callback?.("test-token-" + (++next)), 50);
  };
  window.__turnstile = { renders: [], resets: 0 };
  window.turnstile = {
    render(container, options) {
      const id = "widget-" + widgets.size;
      widgets.set(id, options);
      window.__turnstile.renders.push({ sitekey: options.sitekey, action: options.action, theme: options.theme, appearance: options.appearance });
      issue(id);
      return id;
    },
    reset(id) { window.__turnstile.resets++; issue(id); },
    remove(id) { widgets.delete(id); },
  };
})();
`;

interface Reply {
  status: number;
  body: unknown;
}

interface Server {
  /** The JSON bodies the form posted, in order. */
  posts: Record<string, unknown>[];
  /** What the next posts get back; the last one repeats. */
  replies: Reply[];
}

async function standIn(page: Page, replies: Reply[] = [{ status: 200, body: { ok: true } }]) {
  const server: Server = { posts: [], replies };
  await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: FAKE_TURNSTILE }),
  );
  await page.route("**/api/contact", async (route: Route) => {
    const request = route.request();
    if (request.method() === "GET") {
      return route.fulfill({ json: { siteKey: TEST_SITE_KEY } });
    }
    server.posts.push(request.postDataJSON() as Record<string, unknown>);
    // A moment's wait, so the sending state can be seen.
    await new Promise((resolve) => setTimeout(resolve, 300));
    const reply = server.replies[Math.min(server.posts.length - 1, server.replies.length - 1)]!;
    return route.fulfill({ status: reply.status, json: reply.body });
  });
  return server;
}

/** Opens the home page in the standard view (no 3D), at the contact form. */
async function openForm(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The form refuses sends made faster than a person could fill it in.
  await page.clock.install();
  await page.goto("/#contact");
  const form = page.getByRole("form", { name: "Send me a message" });
  await form.scrollIntoViewIfNeeded();
  return form;
}

async function fillValid(page: Page) {
  await page.getByLabel("Full name").fill("Alex Example");
  await page.getByLabel("Email address").fill("alex@example.com");
  await page.getByLabel("Subject").selectOption("Project collaboration");
  await page
    .getByRole("textbox", { name: "Message" })
    .fill("Hello Nadeesha, I would like to talk about a project.");
  await page.clock.fastForward(5_000);
}

const send = (page: Page) => page.getByRole("button", { name: /send message/i }).click();

test.describe("contact form", () => {
  test("sits beside the contact details, with every field labelled", async ({ page, isMobile }) => {
    await standIn(page);
    const form = await openForm(page);
    await expect(form).toBeVisible();
    for (const label of ["Full name", "Email address", "Phone number", "Website", "Subject"]) {
      await expect(page.getByLabel(label), label).toBeVisible();
    }
    await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveAttribute("autocomplete", "name");
    await expect(page.getByLabel("Email address")).toHaveAttribute("autocomplete", "email");
    await expect(page.getByLabel("Phone number")).toHaveAttribute("autocomplete", "tel");
    await expect(page.getByLabel("Subject")).toHaveAttribute("required", "");
    // The honeypot is out of reach: hidden from assistive technology, off the tab order.
    await expect(page.locator("#contact-botcheck")).toHaveAttribute("tabindex", "-1");
    await expect(page.locator(".contact-trap")).toHaveAttribute("aria-hidden", "true");

    const panel = page.locator("#contact .panel", { has: form });
    const details = page.locator("#contact dl.panel");
    const [formBox, detailsBox] = [await panel.boundingBox(), await details.boundingBox()];
    if (isMobile) {
      // Phones: the form first, the details after it.
      expect(detailsBox!.y).toBeGreaterThan(formBox!.y + formBox!.height - 1);
    } else {
      // Wide screens: side by side, the form the wider of the two.
      expect(Math.abs(detailsBox!.y - formBox!.y)).toBeLessThan(2);
      expect(formBox!.width).toBeGreaterThan(detailsBox!.width);
    }
    expect(await horizontalOverflow(page)).toBe(0);
  });

  test("an empty send marks each required field, says why, and focuses the first", async ({
    page,
  }) => {
    const server = await standIn(page);
    await openForm(page);
    await send(page);

    const name = page.getByLabel("Full name");
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription("Please enter your name.");
    await expect(page.getByLabel("Email address")).toHaveAccessibleDescription(
      "Please enter your email address.",
    );
    await expect(page.getByLabel("Subject")).toHaveAccessibleDescription(
      "Please choose a reason for getting in touch.",
    );
    await expect(page.getByRole("textbox", { name: "Message" })).toHaveAccessibleDescription(
      // The error, then the character count.
      /^Please write your message\. 0 of 5,000 characters$/,
    );
    // Optional fields are never marked.
    await expect(page.getByLabel("Phone number")).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#contact").getByRole("status")).toHaveText(
      "Please correct 4 fields.",
    );
    expect(server.posts).toHaveLength(0);

    // Fixing a field clears its message as it is typed.
    await name.fill("Alex");
    await expect(name).not.toHaveAttribute("aria-invalid", "true");
  });

  test("a wrong email address is caught when the field is left", async ({ page }) => {
    await standIn(page);
    await openForm(page);
    const email = page.getByLabel("Email address");
    await email.fill("alex@example");
    await email.blur();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription(
      "Please enter a valid email address, like name@example.com.",
    );
    await email.fill("alex@example.com");
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
  });

  test("a valid message is sent once, with the spam check, then the form clears", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    const server = await standIn(page);
    await openForm(page);
    await fillValid(page);
    await page.getByLabel("Website").fill("alexportfolio.com");

    // The send button (its name changes while sending).
    const button = page.locator('#contact button[type="submit"]');
    await button.click();
    // Sending: the button says so and cannot be pressed again.
    await expect(button).toBeDisabled();
    await expect(button).toHaveText(/Sending message/);
    await button.click({ force: true }).catch(() => {});

    const heading = page.getByRole("heading", { name: "Message sent!" });
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();
    await expect(page.locator("#contact").getByRole("status")).toHaveText(/Message sent/);

    expect(server.posts).toHaveLength(1);
    expect(server.posts[0]).toMatchObject({
      name: "Alex Example",
      email: "alex@example.com",
      phone: "",
      website: "alexportfolio.com",
      subject: "Project collaboration",
      message: "Hello Nadeesha, I would like to talk about a project.",
      botcheck: "",
      turnstileToken: expect.stringMatching(/^test-token-/),
    });
    expect(server.posts[0]!.elapsedMs).toBeGreaterThanOrEqual(3_000);
    const renders = await page.evaluate(
      () => (window as unknown as { __turnstile: { renders: unknown[] } }).__turnstile.renders,
    );
    expect(renders[0]).toMatchObject({
      sitekey: TEST_SITE_KEY,
      action: "contact",
      appearance: "interaction-only",
    });

    // Another message starts from an empty form.
    await page.getByRole("button", { name: "Send another message" }).click();
    await expect(page.getByLabel("Full name")).toBeFocused();
    await expect(page.getByLabel("Full name")).toHaveValue("");
    await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("");
    expect(errors).toEqual([]);
  });

  test("when sending fails, the message stays and there is another way to reach me", async ({
    page,
  }) => {
    const server = await standIn(page, [
      { status: 502, body: { ok: false, reason: "send-failed" } },
      { status: 429, body: { ok: false, reason: "rate-limited" } },
      { status: 200, body: { ok: true } },
    ]);
    await openForm(page);
    await fillValid(page);

    await send(page);
    const alert = page.locator("#contact").getByRole("alert");
    await expect(alert).toContainText("Unable to send your message.");
    await expect(alert.getByRole("link")).toHaveAttribute("href", /^mailto:/);
    await expect(page.getByLabel("Full name")).toHaveValue("Alex Example");
    await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue(
      /talk about a project/,
    );

    await send(page);
    await expect(alert).toContainText("Please wait a few minutes");

    // Each try uses a fresh spam-check token.
    await send(page);
    await expect(page.getByRole("heading", { name: "Message sent!" })).toBeVisible();
    expect(server.posts).toHaveLength(3);
    expect(new Set(server.posts.map((post) => post.turnstileToken)).size).toBe(3);
  });

  test("errors the server finds are shown on their fields", async ({ page }) => {
    await standIn(page, [
      {
        status: 422,
        body: {
          ok: false,
          reason: "invalid",
          errors: { email: "Please enter a valid email address." },
        },
      },
    ]);
    await openForm(page);
    await fillValid(page);
    await send(page);
    const email = page.getByLabel("Email address");
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription("Please enter a valid email address.");
    await expect(page.locator("#contact").getByRole("alert")).toContainText(
      "Please correct the highlighted fields.",
    );
  });

  test("where the site has no server, the message can go by email instead", async ({ page }) => {
    // No stand-ins: the test server, like the Docker image, has no /api.
    await openForm(page);
    await fillValid(page);
    await send(page);
    const alert = page.locator("#contact").getByRole("alert");
    await expect(alert).toContainText("can’t send messages here");
    const href = await alert
      .getByRole("link", { name: "Send your message by email instead" })
      .getAttribute("href");
    expect(href).toMatch(
      /^mailto:[^?]+\?subject=Portfolio%20inquiry%3A%20Project%20collaboration&body=/,
    );
    expect(decodeURIComponent(href!.split("body=")[1]!)).toContain(
      "I would like to talk about a project.",
    );
    await expect(page.getByLabel("Full name")).toHaveValue("Alex Example");
  });

  test("can be filled in and sent with the keyboard alone", async ({ page, isMobile }) => {
    test.skip(isMobile, "Keyboard-only check");
    const server = await standIn(page);
    await openForm(page);
    await page.getByLabel("Full name").focus();
    await page.keyboard.type("Alex Example");
    await page.keyboard.press("Tab");
    await page.keyboard.type("alex@example.com");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Phone number")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Website")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Subject")).toBeFocused();
    await page.getByLabel("Subject").selectOption("Technical discussion");
    await page.keyboard.press("Tab");
    await page.keyboard.type("A question about one of your projects.");
    await page.keyboard.press("Tab");
    // The honeypot is skipped: the next stop is the send button.
    await expect(page.getByRole("button", { name: /send message/i })).toBeFocused();
    await page.clock.fastForward(5_000);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Message sent!" })).toBeFocused();
    expect(server.posts).toHaveLength(1);
  });

  test("in the 3D view, a link straight to Contact shows the form at once", async ({ page }) => {
    await needsGpu(page);
    await standIn(page);
    await page.goto("/#contact");
    await expect(page.locator("html")).toHaveAttribute("data-experience", "immersive");
    const panel = page.locator("#contact .panel").first();
    await panel.scrollIntoViewIfNeeded();
    // Revealed within the panel animation, not after every panel above it.
    await expect
      .poll(() => panel.evaluate((element) => Number(getComputedStyle(element).opacity)), {
        timeout: 2_500,
      })
      .toBeGreaterThan(0.95);
  });
});
