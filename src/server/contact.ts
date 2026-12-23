import { Resend } from "resend";
import {
  cleanContact,
  HONEYPOT_FIELD,
  MIN_FILL_MS,
  normaliseWebsite,
  validateContact,
  type ContactResponse,
  type ContactValues,
} from "../lib/contact";

/**
 * The contact form's server side: the one function on an otherwise static
 * site (served at /api/contact by api/contact.ts).
 *
 * GET  tells the form the public Turnstile site key, or that the form cannot
 *      send here (not configured, or a copy of the site with no server).
 * POST checks the request, drops obvious spam, verifies the Turnstile token
 *      with Cloudflare, sends the message to the owner through Resend (Reply-To
 *      the visitor) and, if turned on, a short acknowledgement to the visitor.
 *      It answers success only once Resend has accepted the message.
 *
 * Per-visitor rate limiting is a Vercel Firewall rule in front of this
 * function (see the README), so it holds across every instance.
 *
 * Nothing here logs a visitor's name, address or message.
 *
 * Relative imports only: Vercel bundles this file into the function and does
 * not resolve the "@/" path alias.
 */

const OWNER = "Nadeesha Medagama";
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
/** Largest request body accepted, in bytes; a full form is well under 12 kB. */
const MAX_BODY_BYTES = 20_000;
const MAX_TOKEN_LENGTH = 2048;

interface Config {
  resendKey: string;
  to: string;
  from: string;
  turnstileSecret: string;
  turnstileSiteKey: string;
  acknowledge: boolean;
}

/** The server settings, or null if any is missing (the form then says it cannot send). */
export function readConfig(env: NodeJS.ProcessEnv = process.env): Config | null {
  const resendKey = env.RESEND_API_KEY?.trim();
  const to = env.CONTACT_TO_EMAIL?.trim();
  const from = env.CONTACT_FROM_EMAIL?.trim();
  const turnstileSecret = env.TURNSTILE_SECRET_KEY?.trim();
  const turnstileSiteKey = env.TURNSTILE_SITE_KEY?.trim();
  if (!resendKey || !to || !from || !turnstileSecret || !turnstileSiteKey) return null;
  return {
    resendKey,
    to,
    from,
    turnstileSecret,
    turnstileSiteKey,
    acknowledge: env.CONTACT_SEND_ACKNOWLEDGEMENT?.trim() === "true",
  };
}

function json(
  body: ContactResponse | { siteKey: string },
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

/** One line of JSON per event, for Vercel's logs. Never personal data. */
function log(event: string, detail: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ event: `contact.${event}`, ...detail }));
}

/** Only the site's own pages may post: the Origin must be the host this request came to. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function clientIp(request: Request): string | undefined {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

type Verification = "passed" | "failed" | "unreachable";

/** The action the form gives Turnstile (ContactForm.tsx). */
const TURNSTILE_ACTION = "contact";

/** Asks Cloudflare whether the Turnstile token is genuine (and unused). */
async function verifyTurnstile(
  secret: string,
  token: string,
  ip: string | undefined,
): Promise<Verification> {
  try {
    const response = await fetch(SITEVERIFY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
        idempotency_key: crypto.randomUUID(),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return "unreachable";
    const result = (await response.json()) as {
      success?: unknown;
      action?: unknown;
      "error-codes"?: unknown;
    };
    // A token made for another action is not this form's. (Cloudflare's test
    // keys return no action, so previews can still use them.)
    const ownAction = result.action === undefined || result.action === TURNSTILE_ACTION;
    if (result.success === true && ownAction) return "passed";
    log("verification-failed", {
      codes: Array.isArray(result["error-codes"]) ? result["error-codes"] : [],
      ...(ownAction ? {} : { action: "other" }),
    });
    return "failed";
  } catch {
    return "unreachable";
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function receivedAt(date: Date): string {
  const local = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Colombo",
  }).format(date);
  return `${local} (Sri Lanka time), ${date.toISOString()}`;
}

/** The notification to the owner: a readable HTML email and its plain-text twin. */
export function notification(values: ContactValues, date: Date) {
  const website = values.website ? normaliseWebsite(values.website) : null;
  const rows: [string, string, string?][] = [
    ["Name", values.name],
    ["Email", values.email, `mailto:${values.email}`],
    ["Phone", values.phone || "Not provided"],
    ["Website", website ?? "Not provided", website ?? undefined],
    ["Subject", values.subject],
    ["Received", receivedAt(date)],
  ];

  const text = [
    "New message from the portfolio contact form",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    values.message,
    "",
    `Reply to this email to answer ${values.name} directly.`,
  ].join("\n");

  const cell = "padding:6px 16px 6px 0;vertical-align:top;";
  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#0c1729;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dfe5ee;border-radius:12px;padding:28px;">
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#a2560a;">Portfolio contact form</p>
    <h1 style="margin:0 0 20px;font-size:20px;line-height:1.3;">${escapeHtml(values.subject)}: ${escapeHtml(values.name)}</h1>
    <table role="presentation" style="border-collapse:collapse;font-size:14px;line-height:1.5;">
      ${rows
        .map(
          ([label, value, href]) =>
            `<tr><th scope="row" style="${cell}text-align:left;color:#4a5870;font-weight:600;">${label}</th><td style="${cell}">${
              href
                ? `<a href="${escapeHtml(href)}" style="color:#1e46c2;">${escapeHtml(value)}</a>`
                : escapeHtml(value)
            }</td></tr>`,
        )
        .join("\n      ")}
    </table>
    <h2 style="margin:24px 0 8px;font-size:15px;">Message</h2>
    <div style="white-space:pre-wrap;font-size:15px;line-height:1.6;border-left:3px solid #f59e0b;padding:4px 0 4px 14px;">${escapeHtml(values.message)}</div>
    <p style="margin:24px 0 0;font-size:13px;color:#4a5870;">Reply to this email to answer ${escapeHtml(values.name)} directly.</p>
  </div>
</body>
</html>`;

  return {
    subject: `New portfolio inquiry: ${values.subject} - ${values.name}`,
    text,
    html,
  };
}

/** The short thank-you to the visitor. Promises nothing about when they will hear back. */
export function acknowledgement(values: ContactValues) {
  const paragraphs = [
    `Hello ${values.name},`,
    `Thank you for contacting ${OWNER}. Your message has been received.`,
    "Thank you for taking the time to get in touch. I appreciate your interest and will review your inquiry.",
    `Best regards,\n${OWNER}`,
  ];
  return {
    subject: `Thank you for contacting ${OWNER}`,
    text: `${paragraphs.join("\n\n")}\n\nThis is an automatic confirmation of the message you sent through my portfolio.`,
    html: `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#0c1729;line-height:1.6;">
  ${paragraphs.map((p) => `<p style="margin:0 0 14px;">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("\n  ")}
  <p style="margin:20px 0 0;font-size:13px;color:#4a5870;">This is an automatic confirmation of the message you sent through my portfolio.</p>
</body>
</html>`,
  };
}

async function handlePost(request: Request, config: Config): Promise<Response> {
  if (!sameOrigin(request)) {
    log("rejected", { reason: "origin" });
    return json({ ok: false, reason: "bad-request" }, 403);
  }
  if (!(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return json({ ok: false, reason: "bad-request" }, 415);
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return json({ ok: false, reason: "bad-request" }, 413);
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return json({ ok: false, reason: "bad-request" }, 413);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, reason: "bad-request" }, 400);
  }

  // Spam a person cannot produce: the hidden field filled in, or the form
  // sent within seconds of appearing. Answered like a success, so the sender
  // learns nothing, but nothing is sent.
  const honeypot = body[HONEYPOT_FIELD];
  const elapsed = body.elapsedMs;
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    log("dropped", { reason: "honeypot" });
    return json({ ok: true });
  }
  if (typeof elapsed !== "number" || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    log("dropped", { reason: "too-fast" });
    return json({ ok: true });
  }

  const values = cleanContact(body);
  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) {
    return json({ ok: false, reason: "invalid", errors }, 422);
  }

  const token = body.turnstileToken;
  if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
    return json({ ok: false, reason: "verification" }, 403);
  }
  const verification = await verifyTurnstile(config.turnstileSecret, token, clientIp(request));
  if (verification === "unreachable") {
    log("verification-unreachable");
    return json({ ok: false, reason: "unavailable" }, 503);
  }
  if (verification === "failed") return json({ ok: false, reason: "verification" }, 403);

  // The token is single-use, so it also identifies this submission: a retry
  // of the same request cannot send the email twice.
  const key = (await sha256(token)).slice(0, 40);
  const resend = new Resend(config.resendKey);
  const email = notification(values, new Date());
  try {
    const { error } = await resend.emails.send(
      {
        from: config.from,
        to: config.to,
        replyTo: values.email,
        subject: email.subject,
        text: email.text,
        html: email.html,
        tags: [{ name: "source", value: "portfolio-contact" }],
      },
      { idempotencyKey: `contact-${key}` },
    );
    if (error) {
      log("send-failed", { name: error.name });
      return json({ ok: false, reason: "send-failed" }, 502);
    }
  } catch {
    log("send-failed", { name: "network" });
    return json({ ok: false, reason: "send-failed" }, 502);
  }
  log("sent");

  if (config.acknowledge) {
    const thanks = acknowledgement(values);
    try {
      const { error } = await resend.emails.send(
        {
          from: config.from,
          to: values.email,
          subject: thanks.subject,
          text: thanks.text,
          html: thanks.html,
          tags: [{ name: "source", value: "portfolio-acknowledgement" }],
        },
        { idempotencyKey: `acknowledge-${key}` },
      );
      if (error) log("acknowledgement-failed", { name: error.name });
    } catch {
      log("acknowledgement-failed", { name: "network" });
    }
  }

  return json({ ok: true });
}

/** The /api/contact function. */
export async function handleContact(request: Request): Promise<Response> {
  const config = readConfig();
  if (request.method === "GET" || request.method === "HEAD") {
    return config
      ? json({ siteKey: config.turnstileSiteKey }, 200, { "Cache-Control": "public, max-age=300" })
      : json({ ok: false, reason: "unavailable" }, 503);
  }
  if (request.method !== "POST") {
    return json({ ok: false, reason: "bad-request" }, 405, { Allow: "GET, HEAD, POST" });
  }
  if (!config) {
    log("unavailable", { reason: "not-configured" });
    return json({ ok: false, reason: "unavailable" }, 503);
  }
  return handlePost(request, config);
}
