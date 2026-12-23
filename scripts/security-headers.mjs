/**
 * The production response headers, in one place. vercel.json must carry the
 * same values (tests/hosting.spec.ts checks), and the local preview server
 * sends them too, so the end-to-end tests run under the production policy.
 *
 * 'unsafe-inline' in script-src is required: a Next.js static export inlines
 * its hydration data, and the theme script runs inline before first paint.
 * React style attributes need it in style-src.
 *
 * The one third party: Cloudflare Turnstile, the contact form's spam check,
 * which needs its script and its challenge frame from challenges.cloudflare.com
 * (Cloudflare's documented policy). The form loads it only once a visitor
 * starts filling it in.
 */
const TURNSTILE = "https://challenges.cloudflare.com";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TURNSTILE}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  `frame-src ${TURNSTILE}`,
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
};

/** Cache rules by path: hashed build files forever, images for a day. */
export const CACHE_HEADERS = [
  { source: "/_next/static/(.*)", value: "public, max-age=31536000, immutable" },
  { source: "/images/(.*)", value: "public, max-age=86400, must-revalidate" },
];

/** The local preview is plain HTTP, so it leaves out HSTS and upgrade-insecure-requests. */
export function localHeaders() {
  const rest = Object.entries(SECURITY_HEADERS).filter(
    ([key]) => key !== "Strict-Transport-Security",
  );
  return {
    ...Object.fromEntries(rest),
    "Content-Security-Policy": CONTENT_SECURITY_POLICY.replace("; upgrade-insecure-requests", ""),
  };
}
