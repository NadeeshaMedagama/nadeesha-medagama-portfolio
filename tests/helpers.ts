import type { Page } from "@playwright/test";

/** Case-study slugs. Kept here, not imported from src/, so the tests check the built site independently. */
export const CASE_STUDIES = [
  "devchoreo",
  "reposync",
  "sri-ko-lms",
  "go-task-orchestrator",
  "adaptive-tasks-k8s",
  "branch-aware-ci",
  "adaptui",
];

export const HOME_SECTIONS = [
  "about",
  "experience",
  "projects",
  "skills",
  "research",
  "education",
  "writing",
  "contact",
];

export const WIDTHS = [360, 390, 430, 768, 1024, 1440, 1920];

/** Collects console errors and uncaught exceptions for the life of the page. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

/** How far the page scrolls sideways. Zero means nothing overflows the viewport. */
export function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}
