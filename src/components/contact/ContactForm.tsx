"use client";

import { ArrowUpRight, ChevronDown, CircleAlert, CircleCheck } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { EmailAddress } from "@/components/ui/EmailAddress";
import {
  CONTACT_FIELDS,
  CONTACT_LIMITS,
  CONTACT_SUBJECTS,
  EMPTY_CONTACT,
  HONEYPOT_FIELD,
  cleanContact,
  contactFieldError,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactResponse,
  type ContactValues,
} from "@/lib/contact";
import { loadTurnstile, type Turnstile } from "@/lib/turnstile";

type Status = "idle" | "sending" | "success" | "failed";

/** Why a send did not go through; each has its own message. */
type Problem = "invalid" | "verification" | "rate-limited" | "unavailable" | "failed";

type Outcome = { sent: true } | { sent: false; problem: Problem; errors?: ContactErrors };

/** The form's links to the server and to Turnstile: outside React, read only in handlers. */
interface Service {
  state: "unknown" | "ready" | "unavailable";
  preparing: Promise<Service["state"]> | null;
  siteKey: string;
  turnstile: Turnstile | null;
  widget: string | undefined;
  token: string | null;
  waiting: ((token: string | null) => void)[];
}

const ENDPOINT = "/api/contact";
/** How long a send waits for Turnstile to hand over a token. */
const TOKEN_WAIT_MS = 10_000;
const SEND_TIMEOUT_MS = 20_000;

const id = (field: ContactField) => `contact-${field}`;
const errorId = (field: ContactField) => `contact-${field}-error`;

function Field({
  field,
  label,
  required = false,
  error,
  children,
}: {
  field: ContactField;
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="contact-field">
      <label htmlFor={id(field)} className="contact-label">
        {label}
        {required ? (
          <span aria-hidden className="contact-required">
            *
          </span>
        ) : (
          <span className="contact-optional">Optional</span>
        )}
      </label>
      {children}
      {error && (
        <p id={errorId(field)} className="contact-error">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * The contact form: name, email, phone and website (optional), a reason and
 * the message, sent to /api/contact, which emails it on.
 *
 * - Checks each field as it is left and everything on send, with the same
 *   rules as the server (lib/contact.ts); the first field to fix gets focus.
 * - One send at a time: the button is disabled while sending.
 * - Success only when the server says the email was accepted; on any problem
 *   the message stays in the form, with a way to email directly instead.
 * - Spam: Cloudflare Turnstile (loaded when the form is first focused, so
 *   readers who never use it load nothing from Cloudflare), a hidden field
 *   people never fill in, and the time on screen.
 * - Where the site has no server (the Docker image, `next dev`), the form
 *   says so on send and offers the message as a ready-made email.
 */
export function ContactForm({ email }: { email: string }) {
  const [values, setValues] = useState<ContactValues>(EMPTY_CONTACT);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const form = useRef<HTMLFormElement>(null);
  const widgetBox = useRef<HTMLDivElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const shownAt = useRef(0);
  const sending = useRef(false);
  const edited = useRef(new Set<ContactField>());
  const service = useRef<Service>({
    state: "unknown",
    preparing: null,
    siteKey: "",
    turnstile: null,
    widget: undefined,
    token: null,
    waiting: [],
  });

  const handOver = useCallback((token: string | null) => {
    const waiting = service.current.waiting.splice(0);
    for (const resolve of waiting) resolve(token);
  }, []);

  /** Puts the (usually invisible) Turnstile widget in the form, in the page's theme. */
  const renderWidget = useCallback(() => {
    const current = service.current;
    const box = widgetBox.current;
    if (!current.turnstile || !box) return;
    if (current.widget !== undefined) current.turnstile.remove(current.widget);
    current.token = null;
    current.widget = current.turnstile.render(box, {
      sitekey: current.siteKey,
      action: "contact",
      appearance: "interaction-only",
      size: "flexible",
      theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
      callback: (token) => {
        current.token = token;
        handOver(token);
      },
      "expired-callback": () => {
        current.token = null;
        if (current.widget !== undefined) current.turnstile?.reset(current.widget);
      },
      "error-callback": () => {
        current.token = null;
      },
    });
  }, [handOver]);

  /**
   * Asks the server whether the form can send here and, if so, starts
   * Turnstile. Runs when the form is first focused, and again on a send if
   * a first attempt was cut short (no connection, or Turnstile blocked).
   *
   * "unavailable": the server says this site cannot send (no function here,
   * or it is not configured). "unknown": not known yet; worth another try.
   */
  const prepare = useCallback((): Promise<Service["state"]> => {
    const current = service.current;
    if (current.state !== "unknown") return Promise.resolve(current.state);
    if (current.preparing) return current.preparing;
    current.preparing = (async (): Promise<Service["state"]> => {
      try {
        if (!current.siteKey) {
          let response: Response;
          try {
            response = await fetch(ENDPOINT, { headers: { Accept: "application/json" } });
          } catch {
            return "unknown";
          }
          const config = response.ok
            ? ((await response.json().catch(() => null)) as { siteKey?: unknown } | null)
            : null;
          if (typeof config?.siteKey !== "string" || config.siteKey === "") {
            current.state = "unavailable";
            return current.state;
          }
          current.siteKey = config.siteKey;
        }
        try {
          current.turnstile = await loadTurnstile();
          renderWidget();
          current.state = "ready";
        } catch {
          return "unknown";
        }
        return current.state;
      } finally {
        current.preparing = null;
      }
    })();
    return current.preparing;
  }, [renderWidget]);

  const tokenFor = (wait: number) =>
    new Promise<string | null>((resolve) => {
      const current = service.current;
      if (current.token) {
        resolve(current.token);
        return;
      }
      let timer = 0;
      const done = (token: string | null) => {
        window.clearTimeout(timer);
        resolve(token);
      };
      timer = window.setTimeout(() => {
        current.waiting = current.waiting.filter((waiter) => waiter !== done);
        resolve(null);
      }, wait);
      current.waiting.push(done);
    });

  /** A token works once: after every send, Turnstile makes a fresh one. */
  const spendToken = () => {
    const current = service.current;
    current.token = null;
    if (current.turnstile && current.widget !== undefined) current.turnstile.reset(current.widget);
  };

  useEffect(() => {
    shownAt.current = performance.now();
    const element = form.current;
    if (!element) return;
    // Nothing loads until someone starts using the form: no request and no
    // Cloudflare script for visitors who only read the page.
    const onFocus = () => void prepare();
    element.addEventListener("focusin", onFocus, { once: true });

    // The widget follows the theme (it only shows when Cloudflare needs a click).
    const themeWatch = new MutationObserver(() => {
      if (service.current.state === "ready") renderWidget();
    });
    themeWatch.observe(document.documentElement, { attributeFilter: ["data-theme"] });

    const current = service.current;
    return () => {
      themeWatch.disconnect();
      element.removeEventListener("focusin", onFocus);
      if (current.turnstile && current.widget !== undefined)
        current.turnstile.remove(current.widget);
      current.widget = undefined;
    };
  }, [prepare, renderWidget]);

  useEffect(() => {
    if (status === "success") successHeading.current?.focus();
  }, [status]);

  type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

  const onChange = (event: ChangeEvent<Control>) => {
    const field = event.target.name as ContactField;
    const value = event.target.value;
    edited.current.add(field);
    setValues((previous) => ({ ...previous, [field]: value }));
    // A field already marked wrong is checked again as it changes, so the
    // message goes as soon as it is fixed.
    if (errors[field]) {
      setErrors((previous) => ({
        ...previous,
        [field]: contactFieldError(field, cleanContact({ [field]: value })[field]),
      }));
    }
  };

  /** A field is checked when it is left, once something has been typed in it. */
  const onBlur = (event: FocusEvent<Control>) => {
    const field = event.target.name as ContactField;
    if (!edited.current.has(field) && !errors[field]) return;
    const error = contactFieldError(field, cleanContact(values)[field]);
    setErrors((previous) => ({ ...previous, [field]: error }));
  };

  async function send(cleaned: ContactValues): Promise<Outcome> {
    const ready = await prepare();
    if (ready === "unavailable") return { sent: false, problem: "unavailable" };
    if (ready === "unknown") return { sent: false, problem: "failed" };
    const token = await tokenFor(TOKEN_WAIT_MS);
    if (!token) return { sent: false, problem: "verification" };

    let response: Response;
    try {
      response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...cleaned,
          [HONEYPOT_FIELD]: honeypot.current?.value ?? "",
          elapsedMs: Math.round(performance.now() - shownAt.current),
          turnstileToken: token,
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
    } catch {
      spendToken();
      return { sent: false, problem: "failed" };
    }
    spendToken();
    const result = (await response.json().catch(() => null)) as ContactResponse | null;
    if (response.ok && result?.ok) return { sent: true };
    if (response.status === 429) return { sent: false, problem: "rate-limited" };
    if (result && !result.ok && result.reason === "invalid") {
      return { sent: false, problem: "invalid", errors: result.errors };
    }
    if (result && !result.ok && result.reason === "verification") {
      return { sent: false, problem: "verification" };
    }
    return { sent: false, problem: "failed" };
  }

  const focusField = (field: ContactField) => document.getElementById(id(field))?.focus();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const cleaned = cleanContact(values);
    const found = validateContact(cleaned);
    setErrors(found);
    const wrong = CONTACT_FIELDS.filter((field) => found[field]);
    if (wrong.length > 0) {
      setProblem(null);
      setStatus("idle");
      setAnnouncement(
        wrong.length === 1 ? "Please correct 1 field." : `Please correct ${wrong.length} fields.`,
      );
      focusField(wrong[0]!);
      return;
    }

    sending.current = true;
    setStatus("sending");
    setProblem(null);
    setAnnouncement("Sending your message.");
    const outcome = await send(cleaned);
    sending.current = false;

    if (outcome.sent) {
      setValues(EMPTY_CONTACT);
      setErrors({});
      edited.current.clear();
      setStatus("success");
      setAnnouncement("Message sent. Thank you for reaching out.");
      return;
    }
    setStatus("failed");
    setProblem(outcome.problem);
    setAnnouncement("");
    if (outcome.problem === "invalid" && outcome.errors) {
      setErrors(outcome.errors);
      const first = CONTACT_FIELDS.find((field) => outcome.errors?.[field]);
      if (first) focusField(first);
    }
  }

  const another = () => {
    setStatus("idle");
    setProblem(null);
    setAnnouncement("");
    // After the form is shown again.
    window.requestAnimationFrame(() => focusField("name"));
  };

  const draft = cleanContact(values);
  const mailto = `mailto:${email}?subject=${encodeURIComponent(
    draft.subject ? `Portfolio inquiry: ${draft.subject}` : "Portfolio inquiry",
  )}&body=${encodeURIComponent(
    [draft.message, "", draft.name, draft.phone, draft.website].filter(Boolean).join("\n"),
  )}`;

  const describedBy = (field: ContactField) => (errors[field] ? errorId(field) : undefined);
  const sendingNow = status === "sending";

  return (
    <div className="contact-form-wrap">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <div hidden={status !== "success"} className="contact-success">
        <span aria-hidden className="contact-success-mark">
          <CircleCheck className="size-7" strokeWidth={1.75} />
        </span>
        <h4 ref={successHeading} tabIndex={-1} className="contact-success-title">
          Message sent!
        </h4>
        <p className="text-muted">Thank you for reaching out. Your message has been received.</p>
        <button type="button" onClick={another} className="contact-again link-underline">
          Send another message
        </button>
      </div>

      <form
        ref={form}
        hidden={status === "success"}
        noValidate
        onSubmit={submit}
        aria-labelledby="contact-form-heading"
        aria-busy={sendingNow}
        className="contact-form"
      >
        <Field field="name" label="Full name" required error={errors.name}>
          <input
            id={id("name")}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={CONTACT_LIMITS.name}
            placeholder="Your name"
            value={values.name}
            onChange={onChange}
            onBlur={onBlur}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("name")}
            className="contact-input"
          />
        </Field>

        <Field field="email" label="Email address" required error={errors.email}>
          <input
            id={id("email")}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={CONTACT_LIMITS.email}
            placeholder="Your email address"
            value={values.email}
            onChange={onChange}
            onBlur={onBlur}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("email")}
            className="contact-input"
          />
        </Field>

        <div className="contact-pair">
          <Field field="phone" label="Phone number" error={errors.phone}>
            <input
              id={id("phone")}
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={CONTACT_LIMITS.phone}
              placeholder="Your phone number"
              value={values.phone}
              onChange={onChange}
              onBlur={onBlur}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={describedBy("phone")}
              className="contact-input"
            />
          </Field>
          <Field field="website" label="Website" error={errors.website}>
            <input
              id={id("website")}
              name="website"
              type="url"
              autoComplete="url"
              maxLength={CONTACT_LIMITS.website}
              placeholder="yourwebsite.com"
              value={values.website}
              onChange={onChange}
              onBlur={onBlur}
              aria-invalid={errors.website ? true : undefined}
              aria-describedby={describedBy("website")}
              className="contact-input"
            />
          </Field>
        </div>

        <Field field="subject" label="Subject" required error={errors.subject}>
          <div className="contact-select">
            <select
              id={id("subject")}
              name="subject"
              required
              value={values.subject}
              onChange={onChange}
              onBlur={onBlur}
              aria-invalid={errors.subject ? true : undefined}
              aria-describedby={describedBy("subject")}
              className="contact-input"
              data-empty={values.subject === "" ? "" : undefined}
            >
              <option value="">Select a reason for contacting me</option>
              {CONTACT_SUBJECTS.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="contact-select-icon" />
          </div>
        </Field>

        <Field field="message" label="Message" required error={errors.message}>
          <textarea
            id={id("message")}
            name="message"
            required
            rows={6}
            maxLength={CONTACT_LIMITS.message}
            placeholder="Tell me about your inquiry..."
            value={values.message}
            onChange={onChange}
            onBlur={onBlur}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={
              [describedBy("message"), "contact-message-count"].filter(Boolean).join(" ") ||
              undefined
            }
            className="contact-input contact-textarea"
          />
          <p id="contact-message-count" className="contact-count">
            {values.message.length.toLocaleString("en-GB")} of{" "}
            {CONTACT_LIMITS.message.toLocaleString("en-GB")} characters
          </p>
        </Field>

        {/* For bots only: hidden from people and assistive technology. */}
        <div aria-hidden className="contact-trap">
          <label htmlFor="contact-botcheck">Leave this field empty</label>
          <input
            ref={honeypot}
            id="contact-botcheck"
            name={HONEYPOT_FIELD}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>

        <div ref={widgetBox} className="contact-turnstile" />

        {status === "failed" && problem && (
          <div role="alert" className="contact-notice">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div>
              {problem === "invalid" && <p>Please correct the highlighted fields.</p>}
              {problem === "verification" && (
                <p>
                  The spam check could not confirm this message. Please try again, or email me at{" "}
                  <a href={`mailto:${email}`} className="link-underline">
                    <EmailAddress address={email} />
                  </a>
                  .
                </p>
              )}
              {problem === "rate-limited" && (
                <p>
                  Too many messages have come from your connection. Please wait a few minutes and
                  try again, or email me at{" "}
                  <a href={`mailto:${email}`} className="link-underline">
                    <EmailAddress address={email} />
                  </a>
                  .
                </p>
              )}
              {problem === "failed" && (
                <p>
                  Unable to send your message. Please try again, or email me at{" "}
                  <a href={`mailto:${email}`} className="link-underline">
                    <EmailAddress address={email} />
                  </a>
                  .
                </p>
              )}
              {problem === "unavailable" && (
                <p>
                  This form can&rsquo;t send messages here.{" "}
                  <a href={mailto} className="link-underline">
                    Send your message by email instead
                  </a>{" "}
                  (it opens in your email app, already written), or write to{" "}
                  <a href={`mailto:${email}`} className="link-underline">
                    <EmailAddress address={email} />
                  </a>
                  .
                </p>
              )}
            </div>
          </div>
        )}

        <div className="contact-actions">
          <button
            type="submit"
            disabled={sendingNow}
            aria-describedby="contact-privacy"
            className="contact-submit"
          >
            {sendingNow ? (
              <>
                <span aria-hidden className="contact-spinner" />
                Sending message...
              </>
            ) : (
              <>
                Send message
                <ArrowUpRight aria-hidden className="size-5" strokeWidth={2} />
              </>
            )}
          </button>
          <p id="contact-privacy" className="contact-privacy">
            Your information will only be used to respond to your inquiry. Spam protection by
            Cloudflare Turnstile.
          </p>
        </div>
      </form>
    </div>
  );
}
