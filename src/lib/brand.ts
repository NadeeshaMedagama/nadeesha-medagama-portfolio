/**
 * The N logo, redrawn as vectors from docs/icon.png so it stays sharp at every
 * size (the original is a 2048 px raster). Every icon, the sidebar mark and the
 * sharing cards are built from this file; `npm run images` regenerates the
 * icon files after a change.
 *
 * Coordinates are in a 1024-unit square centred on (512, 512). The letter is a
 * serif N drawn as an outline: N_OUTLINE is the centre line of that outline,
 * stroked with round joins.
 *
 * Two versions, like optical sizes of a typeface:
 * - "detail" is the logo as designed: the outlined N inside a double ring. It
 *   needs about 72 device pixels to read.
 * - "solid" fills the same N and keeps one heavier ring, for 16 to 64 px.
 *
 * No path aliases or other build-only syntax here: Node also imports this file
 * directly in scripts/optimize-images.mjs.
 */

export const LOGO_INK = "#131313";
export const LOGO_PAPER = "#FFFFFF";

/** Centre line of the N's outline. The 3D logo in the immersive scene is extruded from it too. */
export const N_OUTLINE =
  "M337.5 342.5H420.5L615 600.6V400Q615 359 575 359V342.5H686.5V359Q646 359 646 400V682H616.5L409 407V624.5Q409 665.5 449 665.5V682H338V665.5Q378 665.5 378 624.5V400Q378 359 337.5 359Z";

export type LogoVersion = "detail" | "solid";

/** How large the ring and letter are drawn, relative to the original artwork. */
export const LOGO_SCALE = {
  /** A round badge: the ring sits just inside the circle's edge. */
  badge: 1.4,
  /** The original square layout, with generous space around the ring. */
  original: 1,
  /** A square app icon. */
  appIcon: 1.3,
  /** Inside the 80% safe zone of an Android maskable icon. */
  maskable: 1.15,
} as const;

function scaled(scale: number, content: string) {
  return scale === 1
    ? content
    : `<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${content}</g>`;
}

/** The ring and the N, without a background. */
export function logoMark(version: LogoVersion, scale: number, color = LOGO_PAPER) {
  const content =
    version === "detail"
      ? `<g fill="none" stroke="${color}"><circle cx="512" cy="512" r="338.5" stroke-width="5"/><circle cx="512" cy="512" r="322.5" stroke-width="5"/><path d="${N_OUTLINE}" stroke-width="19" stroke-linejoin="round"/></g>`
      : `<circle cx="512" cy="512" r="334" fill="none" stroke="${color}" stroke-width="14"/><path d="${N_OUTLINE}" fill="${color}" stroke="${color}" stroke-width="19" stroke-linejoin="round"/>`;
  return scaled(scale, content);
}

/** A round dark badge holding the mark. */
export function logoBadge(version: LogoVersion) {
  return `<circle cx="512" cy="512" r="512" fill="${LOGO_INK}"/>${logoMark(version, LOGO_SCALE.badge)}`;
}

/** A complete SVG document. `shape` is the background: a circle, a full square, or none. */
export function logoSvg({
  version,
  shape,
  scale,
  title = "Nadeesha Medagama",
}: {
  version: LogoVersion;
  shape: "circle" | "square";
  scale?: number;
  title?: string;
}) {
  const body =
    shape === "circle"
      ? logoBadge(version)
      : `<rect width="1024" height="1024" fill="${LOGO_INK}"/>${logoMark(version, scale ?? LOGO_SCALE.original)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><title>${title}</title>${body}</svg>\n`;
}
