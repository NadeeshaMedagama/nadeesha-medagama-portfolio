import { LOGO_INK, LOGO_SCALE, logoMark } from "@/lib/brand";
import { cn } from "@/lib/cn";

// Both versions are drawn; CSS in globals.css shows the outlined original on
// high-resolution screens and the solid version where pixels are coarse.
const markup = [
  `<circle cx="512" cy="512" r="512" fill="${LOGO_INK}"/>`,
  `<g class="logo-solid">${logoMark("solid", LOGO_SCALE.badge)}</g>`,
  `<g class="logo-detail">${logoMark("detail", LOGO_SCALE.badge)}</g>`,
].join("");

/** The N logo as a round badge. Decorative: the name always sits next to it. */
export function Logo({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 1024 1024"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
