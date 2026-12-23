/**
 * The 3D world's colours in each theme. Day matches the light theme, night the
 * dark one; the scene blends between them when the visitor switches. Deep blue
 * carries the structure, warm amber carries the light.
 */

export interface WorldPalette {
  skyTop: string;
  skyBottom: string;
  fog: string;
  fogDensity: number;
  grid: string;
  gridStrength: number;
  /** Solid objects: the logo, desks, pedestals, display frames. */
  body: string;
  bodyMetalness: number;
  bodyRoughness: number;
  /** Secondary surfaces and edges. */
  trim: string;
  /** Deep blue, for structure lines and blue glows. */
  blue: string;
  /** The warm light: path core, rings, orbs. */
  amber: string;
  /** A softer amber for halos. */
  amberSoft: string;
  /** Screens, panels and UI drawn on them. */
  screen: string;
  screenInk: string;
  dust: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyIntensity: number;
  focusIntensity: number;
}

/**
 * Day: a pale sky with ink-blue solids, like the logo printed on white, so
 * shapes read clearly against the light. Amber stays saturated for the light.
 */
export const DAY: WorldPalette = {
  skyTop: "#f3f6fc",
  skyBottom: "#c8d5ee",
  fog: "#dbe4f4",
  fogDensity: 0.009,
  grid: "#2f54c4",
  gridStrength: 0.5,
  body: "#1a2950",
  bodyMetalness: 0.1,
  bodyRoughness: 0.62,
  trim: "#5d76b8",
  blue: "#1e46c2",
  amber: "#ec7a00",
  amberSoft: "#ff9a2a",
  screen: "#ffffff",
  screenInk: "#1e46c2",
  dust: "#2f54c4",
  hemiSky: "#ffffff",
  hemiGround: "#8ea2cc",
  hemiIntensity: 0.8,
  keyIntensity: 2.2,
  focusIntensity: 24,
};

export const NIGHT: WorldPalette = {
  skyTop: "#03060f",
  skyBottom: "#0a1530",
  fog: "#060c1c",
  fogDensity: 0.016,
  grid: "#5f86ff",
  gridStrength: 0.22,
  body: "#121d37",
  bodyMetalness: 0.55,
  bodyRoughness: 0.32,
  trim: "#2a3c66",
  blue: "#6f93ff",
  amber: "#ffad4d",
  amberSoft: "#ff8a2a",
  screen: "#0b1630",
  screenInk: "#8aacff",
  dust: "#ffd29a",
  hemiSky: "#5470b8",
  hemiGround: "#05070d",
  hemiIntensity: 0.9,
  keyIntensity: 1.4,
  focusIntensity: 140,
};
