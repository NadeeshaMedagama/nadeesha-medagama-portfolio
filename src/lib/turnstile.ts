/**
 * Cloudflare Turnstile, the contact form's spam check. Its script is the only
 * third-party code on the site, so it loads on demand, when the form is about
 * to be used, never with the page. The Content-Security-Policy allows exactly
 * its origin (scripts/security-headers.mjs).
 */

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileOptions {
  sitekey: string;
  action?: string;
  theme?: "auto" | "light" | "dark";
  appearance?: "always" | "execute" | "interaction-only";
  size?: "normal" | "flexible" | "compact";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (code?: string) => void;
}

export interface Turnstile {
  render(container: HTMLElement, options: TurnstileOptions): string | undefined;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | null = null;

/** Loads Turnstile's script once; resolves with its API. */
export function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;
  loading = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error("Turnstile did not start."));
    };
    script.onerror = () => {
      // Let a later attempt try again (a flaky connection, say).
      loading = null;
      script.remove();
      reject(new Error("Turnstile could not be loaded."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
