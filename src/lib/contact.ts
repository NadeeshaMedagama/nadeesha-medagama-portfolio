/**
 * The contact form's fields and their rules, shared by the form in the
 * browser (components/contact/ContactForm.tsx) and the function that sends
 * the email (src/server/contact.ts), so both check exactly the same things.
 *
 * Plain TypeScript with relative imports only: Vercel bundles this into the
 * function as it is.
 */

export const CONTACT_SUBJECTS = [
  "Software engineering opportunity",
  "Internship or job opportunity",
  "Project collaboration",
  "Technical discussion",
  "Research collaboration",
  "General inquiry",
  "Other",
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

export const CONTACT_FIELDS = ["name", "email", "phone", "website", "subject", "message"] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number];

export type ContactValues = Record<ContactField, string>;

export type ContactErrors = Partial<Record<ContactField, string>>;

/** Longest accepted value for each field, in characters. */
export const CONTACT_LIMITS: Record<ContactField, number> = {
  name: 100,
  email: 254,
  phone: 30,
  website: 200,
  subject: 60,
  message: 5000,
};

/** The shortest message worth sending. */
export const MESSAGE_MIN = 10;

/**
 * A hidden field people never see or fill in. Bots that fill every field do,
 * and their submissions are dropped without an email. Its name means nothing
 * to browser autofill (unlike "address" or "company"), so a visitor who
 * autofills their details never fills it by accident.
 */
export const HONEYPOT_FIELD = "botcheck";

/** A form sent sooner than this after it appeared was not filled in by a person. */
export const MIN_FILL_MS = 3000;

export const EMPTY_CONTACT: ContactValues = {
  name: "",
  email: "",
  phone: "",
  website: "",
  subject: "",
  message: "",
};

// Letters, spaces and the punctuation names and phone numbers use; no control
// characters, which could break an email header.
const CONTROL = /[\u0000-\u001f\u007f]/;
const CONTROL_EXCEPT_NEWLINES = /[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f]/;
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const PHONE = /^\+?[\d\s().-]{6,30}$/;

/** "example.com" or "https://example.com/x" to a full https URL, or null if it is not a website. */
export function normaliseWebsite(value: string): string | null {
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!url.hostname.includes(".") || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Trims every field and keeps only the known ones, as strings. */
export function cleanContact(input: Record<string, unknown>): ContactValues {
  const values = { ...EMPTY_CONTACT };
  for (const field of CONTACT_FIELDS) {
    const value = input[field];
    if (typeof value === "string") values[field] = value.trim();
  }
  // One line for everything but the message.
  for (const field of CONTACT_FIELDS) {
    if (field !== "message") values[field] = values[field].replace(/\s+/g, " ");
  }
  values.message = values.message.replace(/\r\n?/g, "\n");
  return values;
}

/** The message to show for one field, or undefined if it is fine. */
export function contactFieldError(field: ContactField, value: string): string | undefined {
  const limit = CONTACT_LIMITS[field];
  switch (field) {
    case "name":
      if (!value) return "Please enter your name.";
      if (value.length > limit) return `Please keep your name under ${limit} characters.`;
      if (CONTROL.test(value)) return "Please use letters, spaces and ordinary punctuation.";
      return undefined;
    case "email":
      if (!value) return "Please enter your email address.";
      if (value.length > limit || !EMAIL.test(value))
        return "Please enter a valid email address, like name@example.com.";
      return undefined;
    case "phone":
      if (!value) return undefined;
      if (!PHONE.test(value))
        return "Please enter a phone number with digits, spaces, +, - or brackets.";
      return undefined;
    case "website":
      if (!value) return undefined;
      if (value.length > limit || !normaliseWebsite(value))
        return "Please enter a website address, like example.com.";
      return undefined;
    case "subject":
      if (!value) return "Please choose a reason for getting in touch.";
      if (!(CONTACT_SUBJECTS as readonly string[]).includes(value))
        return "Please choose one of the listed reasons.";
      return undefined;
    case "message":
      if (!value) return "Please write your message.";
      if (value.length < MESSAGE_MIN)
        return `Please write a little more (at least ${MESSAGE_MIN} characters).`;
      if (value.length > limit)
        return `Please keep your message under ${limit.toLocaleString("en-GB")} characters.`;
      if (CONTROL_EXCEPT_NEWLINES.test(value))
        return "Your message contains characters that cannot be sent.";
      return undefined;
  }
}

/** Every field's error, in form order; empty when the form can be sent. */
export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};
  for (const field of CONTACT_FIELDS) {
    const error = contactFieldError(field, values[field]);
    if (error) errors[field] = error;
  }
  return errors;
}

/** What the form sends to /api/contact. */
export interface ContactRequest extends ContactValues {
  /** The honeypot: always empty from a person. */
  [HONEYPOT_FIELD]: string;
  /**
   * How long the form had been on screen, in milliseconds: a duration, so a
   * visitor whose clock is wrong is never mistaken for a bot.
   */
  elapsedMs: number;
  /** The Cloudflare Turnstile token for this submission. */
  turnstileToken: string;
}

/** What /api/contact answers. */
export type ContactResponse =
  | { ok: true }
  | {
      ok: false;
      reason:
        "invalid" | "verification" | "rate-limited" | "unavailable" | "send-failed" | "bad-request";
      errors?: ContactErrors;
    };
