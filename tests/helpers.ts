import { test, type Page } from "@playwright/test";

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

/**
 * Why a test of the 3D world is skipped: the browser draws WebGL without a GPU
 * (GitHub's runners, `npm run test:no-gpu`), so the site shows the standard
 * view, as it does for visitors. These tests run on a machine with a GPU.
 */
export const NO_GPU =
  "This browser draws WebGL without a GPU, so the site shows the standard view: 3D tests need a GPU";

/**
 * Whether this browser draws WebGL on a GPU, by the renderer's name (noted on
 * the test). Its own copy of the site's check (src/lib/immersive/webgl.ts), so
 * the tests check the site independently.
 */
export async function drawsOnGpu(page: Page): Promise<boolean> {
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "";
    const name = String(gl.getParameter(gl.RENDERER) ?? "");
    if (name && name !== "WebKit WebGL") return name;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : name;
  });
  test.info().annotations.push({ type: "WebGL renderer", description: renderer || "none" });
  return (
    renderer !== "" && !/swiftshader|llvmpipe|softpipe|software|basic render driver/i.test(renderer)
  );
}

/** Skips the test where there is no GPU (see NO_GPU). Call it first, before loading a page. */
export async function needsGpu(page: Page): Promise<void> {
  test.skip(!(await drawsOnGpu(page)), NO_GPU);
}
