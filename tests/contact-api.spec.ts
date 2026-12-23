import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { expect, test } from "@playwright/test";
import ts from "typescript";
import { handleContact } from "../src/server/contact";

/**
 * The contact function (/api/contact), run directly in Node: Cloudflare's
 * siteverify and Resend's API are stood in for by a fake fetch, so every case
 * (spam, verification failure, the email provider failing) is checked without
 * sending anything. A real delivery is checked on a preview deployment (README).
 */

const SITE = "https://portfolio.example";

const ENV = {
  RESEND_API_KEY: "re_test_key",
  CONTACT_TO_EMAIL: "owner@example.com",
  CONTACT_FROM_EMAIL: "Portfolio Contact <contact@example.com>",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
  TURNSTILE_SITE_KEY: "1x00000000000000000000BB",
};

const VALID = {
  name: "Alex Example",
  email: "alex@example.com",
  phone: "",
  website: "alexportfolio.com",
  subject: "Internship or job opportunity",
  message: "Hello Nadeesha,\nI would like to discuss a software engineering internship.",
  botcheck: "",
  elapsedMs: 15_000,
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
};

interface Call {
  url: string;
  body: Record<string, unknown>;
  headers: Headers;
}

interface Network {
  turnstile?: Record<string, unknown> | "unreachable";
  /** Status for each Resend call in turn (default 200). */
  resend?: number[];
}

let calls: Call[] = [];
const realFetch = globalThis.fetch;

function stubNetwork({ turnstile = { success: true }, resend = [] }: Network = {}) {
  calls = [];
  let sent = 0;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({
      url,
      body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {},
      headers: new Headers(init?.headers),
    });
    if (url.startsWith("https://challenges.cloudflare.com/")) {
      if (turnstile === "unreachable") throw new TypeError("fetch failed");
      return Response.json(turnstile);
    }
    if (url.startsWith("https://api.resend.com/")) {
      const status = resend[sent] ?? 200;
      sent += 1;
      return status === 200
        ? Response.json({ id: `email_${sent}` })
        : Response.json(
            { statusCode: status, name: "internal_server_error", message: "Provider failure" },
            { status },
          );
    }
    throw new Error(`Unexpected request to ${url}`);
  }) as typeof fetch;
}

const toCloudflare = () => calls.filter((call) => call.url.includes("challenges.cloudflare.com"));
const toResend = () => calls.filter((call) => call.url.includes("api.resend.com"));

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${SITE}/api/contact`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: SITE,
      "x-forwarded-host": "portfolio.example",
      "x-real-ip": "203.0.113.7",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function answer(response: Response) {
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

test.describe("contact function", () => {
  test.skip(({ isMobile }) => isMobile, "server code: run once");

  const saved: Record<string, string | undefined> = {};
  test.beforeEach(() => {
    for (const key of [...Object.keys(ENV), "CONTACT_SEND_ACKNOWLEDGEMENT"]) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
    Object.assign(process.env, ENV);
    stubNetwork();
  });
  test.afterEach(() => {
    globalThis.fetch = realFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  test("GET gives the form the public Turnstile site key, or says it cannot send", async () => {
    const ready = await handleContact(new Request(`${SITE}/api/contact`));
    expect(ready.status).toBe(200);
    const text = await ready.text();
    expect(JSON.parse(text)).toEqual({ siteKey: ENV.TURNSTILE_SITE_KEY });
    // Only the public key: never a secret or where the email goes.
    for (const secret of [ENV.TURNSTILE_SECRET_KEY, ENV.RESEND_API_KEY, ENV.CONTACT_TO_EMAIL]) {
      expect(text).not.toContain(secret);
    }

    delete process.env.RESEND_API_KEY;
    const missing = await answer(await handleContact(new Request(`${SITE}/api/contact`)));
    expect(missing).toEqual({ status: 503, body: { ok: false, reason: "unavailable" } });
  });

  test("a valid message is verified, then emailed to the owner with Reply-To the visitor", async () => {
    // What Cloudflare answers for a real widget.
    stubNetwork({ turnstile: { success: true, action: "contact", hostname: "portfolio.example" } });
    const result = await answer(await handleContact(post(VALID)));
    expect(result).toEqual({ status: 200, body: { ok: true } });

    const [verify] = toCloudflare();
    expect(verify?.body).toMatchObject({
      secret: ENV.TURNSTILE_SECRET_KEY,
      response: VALID.turnstileToken,
      remoteip: "203.0.113.7",
    });

    const sent = toResend();
    expect(sent).toHaveLength(1);
    const email = sent[0]!;
    expect(email.headers.get("authorization")).toBe(`Bearer ${ENV.RESEND_API_KEY}`);
    expect(email.headers.get("idempotency-key")).toMatch(/^contact-[0-9a-f]{40}$/);
    expect(email.body).toMatchObject({
      from: ENV.CONTACT_FROM_EMAIL,
      to: ENV.CONTACT_TO_EMAIL,
      reply_to: VALID.email,
      subject: "New portfolio inquiry: Internship or job opportunity - Alex Example",
    });
    const text = String(email.body.text);
    expect(text).toContain("Name: Alex Example");
    expect(text).toContain("Email: alex@example.com");
    expect(text).toContain("Phone: Not provided");
    expect(text).toContain("Website: https://alexportfolio.com/");
    expect(text).toContain(VALID.message);
    expect(text).toMatch(/Received: .*Sri Lanka time/);
    expect(String(email.body.html)).toContain("I would like to discuss");
  });

  test("whatever a visitor types is escaped in the HTML email and cannot add headers", async () => {
    const result = await handleContact(
      post({
        ...VALID,
        name: "Alex <b>Bold</b>\r\nBcc: victim@example.com",
        message: 'Hi <img src=x onerror="alert(1)"> & <script>alert(2)</script> there',
      }),
    );
    expect(result.status).toBe(200);
    const email = toResend()[0]!.body;
    const html = String(email.html);
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<script>alert(2)");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain("Alex &lt;b&gt;Bold&lt;/b&gt;");
    expect(String(email.subject)).not.toMatch(/[\r\n]/);
  });

  test("missing and malformed fields are refused, with a message for each, and nothing is sent", async () => {
    const empty = await answer(
      await handleContact(post({ ...VALID, name: " ", email: "", subject: "", message: "" })),
    );
    expect(empty.status).toBe(422);
    expect(empty.body.reason).toBe("invalid");
    expect(Object.keys(empty.body.errors as object).sort()).toEqual(
      ["email", "message", "name", "subject"].sort(),
    );

    const wrong = await answer(
      await handleContact(
        post({ ...VALID, email: "not-an-email", subject: "Free money", website: "javascript:x" }),
      ),
    );
    expect(wrong.status).toBe(422);
    expect(Object.keys(wrong.body.errors as object).sort()).toEqual([
      "email",
      "subject",
      "website",
    ]);

    const long = await answer(await handleContact(post({ ...VALID, message: "x".repeat(5001) })));
    expect(long.status).toBe(422);
    expect((long.body.errors as Record<string, string>).message).toContain("5,000");

    expect(calls).toHaveLength(0);
  });

  test("phone and website are optional", async () => {
    const result = await handleContact(post({ ...VALID, phone: "", website: "" }));
    expect(result.status).toBe(200);
    expect(String(toResend()[0]!.body.text)).toContain("Website: Not provided");
  });

  test("a failed spam check sends nothing; an unreachable one asks to try later", async () => {
    stubNetwork({ turnstile: { success: false, "error-codes": ["invalid-input-response"] } });
    expect(await answer(await handleContact(post(VALID)))).toEqual({
      status: 403,
      body: { ok: false, reason: "verification" },
    });
    expect(toResend()).toHaveLength(0);

    // A token made for another widget action is refused too.
    stubNetwork({ turnstile: { success: true, action: "login" } });
    expect((await handleContact(post(VALID))).status).toBe(403);
    expect(toResend()).toHaveLength(0);

    stubNetwork({ turnstile: "unreachable" });
    expect((await handleContact(post(VALID))).status).toBe(503);
    expect(toResend()).toHaveLength(0);

    stubNetwork();
    const noToken = await handleContact(post({ ...VALID, turnstileToken: "" }));
    expect(noToken.status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  test("spam a person cannot produce is answered like a success but never sent", async () => {
    const trapped = await answer(await handleContact(post({ ...VALID, botcheck: "http://spam" })));
    expect(trapped).toEqual({ status: 200, body: { ok: true } });
    const instant = await answer(await handleContact(post({ ...VALID, elapsedMs: 400 })));
    expect(instant).toEqual({ status: 200, body: { ok: true } });
    const noTiming: Partial<typeof VALID> = { ...VALID };
    delete noTiming.elapsedMs;
    expect((await handleContact(post(noTiming))).status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  test("if the email provider fails, the visitor is told it failed", async () => {
    stubNetwork({ resend: [500] });
    expect(await answer(await handleContact(post(VALID)))).toEqual({
      status: 502,
      body: { ok: false, reason: "send-failed" },
    });
  });

  test("the acknowledgement goes out only when turned on, and only after the owner's email", async () => {
    // Off by default: one email.
    await handleContact(post(VALID));
    expect(toResend()).toHaveLength(1);

    process.env.CONTACT_SEND_ACKNOWLEDGEMENT = "true";
    stubNetwork();
    expect((await handleContact(post(VALID))).status).toBe(200);
    const [owner, visitor] = toResend();
    expect(owner!.body.to).toBe(ENV.CONTACT_TO_EMAIL);
    expect(visitor!.body).toMatchObject({
      from: ENV.CONTACT_FROM_EMAIL,
      to: VALID.email,
      subject: "Thank you for contacting Nadeesha Medagama",
    });
    expect(String(visitor!.body.text)).toContain("Your message has been received.");
    expect(String(visitor!.body.text)).not.toMatch(/within|hours|days/i);

    // The owner's email failed: no acknowledgement.
    stubNetwork({ resend: [500] });
    expect((await handleContact(post(VALID))).status).toBe(502);
    expect(toResend()).toHaveLength(1);

    // The acknowledgement failed: the message still counts as sent.
    stubNetwork({ resend: [200, 500] });
    expect((await handleContact(post(VALID))).status).toBe(200);
  });

  test("only the site's own pages, sending JSON of a sensible size, may post", async () => {
    const elsewhere = await handleContact(post(VALID, { origin: "https://evil.example" }));
    expect(elsewhere.status).toBe(403);
    const form = await handleContact(post(VALID, { "content-type": "text/plain" }));
    expect(form.status).toBe(415);
    const huge = await handleContact(post({ ...VALID, message: "x".repeat(30_000) }));
    expect(huge.status).toBe(413);
    const broken = await handleContact(post("{not json"));
    expect(broken.status).toBe(400);
    const put = await handleContact(new Request(`${SITE}/api/contact`, { method: "PUT" }));
    expect(put.status).toBe(405);
    expect(calls).toHaveLength(0);
  });

  test("Vercel's build of the function loads in Node and answers", async () => {
    // Vercel compiles api/contact.ts with the tsconfig.json nearest to it, file
    // by file, into a package with no "type": "module". Built with the site's
    // own settings (ES modules), the output could not be loaded at all and
    // every request failed with FUNCTION_INVOCATION_FAILED.
    const root = process.cwd();
    const configPath = ts.findConfigFile(join(root, "api"), ts.sys.fileExists);
    expect(configPath).toBe(join(root, "api", "tsconfig.json"));
    const { config } = ts.readConfigFile(configPath!, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(config, ts.sys, dirname(configPath!));
    expect(parsed.errors).toEqual([]);

    const out = mkdtempSync(join(tmpdir(), "contact-function-"));
    try {
      for (const file of parsed.fileNames) {
        const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
          compilerOptions: parsed.options,
          fileName: file,
        });
        expect(outputText, `${relative(root, file)} compiles to CommonJS`).not.toMatch(
          /^\s*(import|export)\s/m,
        );
        const target = join(out, relative(root, file).replace(/\.ts$/, ".js"));
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, outputText);
      }
      writeFileSync(join(out, "package.json"), JSON.stringify({ private: true }));
      symlinkSync(join(root, "node_modules"), join(out, "node_modules"), "dir");

      const entry = join(out, "api", "contact.js");
      const built = createRequire(entry)(entry) as {
        default: { fetch: (request: Request) => Promise<Response> };
      };
      const response = await built.default.fetch(new Request(`${SITE}/api/contact`));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ siteKey: ENV.TURNSTILE_SITE_KEY });
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  test("without its settings the function sends nothing and says so", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    expect(await answer(await handleContact(post(VALID)))).toEqual({
      status: 503,
      body: { ok: false, reason: "unavailable" },
    });
    expect(calls).toHaveLength(0);
  });
});
