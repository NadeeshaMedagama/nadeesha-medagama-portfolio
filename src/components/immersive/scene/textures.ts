import * as THREE from "three";
import type { Architecture, ProjectVisual } from "@/types/content";

/**
 * Textures drawn on a canvas at run time: screens, diagrams, labels and glows.
 * Nothing is downloaded except real project screenshots, and every diagram is
 * drawn from the same data as the page's own diagrams, so the 3D displays can
 * never disagree with the text.
 *
 * Screens are dark navy in both themes, like real devices, so they read well
 * against the day sky and the night sky alike.
 */

const INK = {
  bg: "#0a1428",
  panel: "#11203f",
  panelEdge: "#22345e",
  text: "#e3ebff",
  muted: "#8297c4",
  blue: "#7d9dff",
  amber: "#ffb45b",
  green: "#6fd6a8",
};

interface Fonts {
  sans: string;
  mono: string;
}

let fonts: Fonts | null = null;

/** The page's own fonts (next/font gives them generated family names). */
export function pageFonts(): Fonts {
  if (fonts) return fonts;
  const style = getComputedStyle(document.documentElement);
  const sans = style.getPropertyValue("--font-jakarta").trim();
  const mono = style.getPropertyValue("--font-jetbrains-mono").trim();
  fonts = {
    sans: sans ? `${sans}, system-ui, sans-serif` : "system-ui, sans-serif",
    mono: mono ? `${mono}, ui-monospace, Menlo, monospace` : "ui-monospace, Menlo, monospace",
  };
  return fonts;
}

/** Waits for the fonts the canvases use, so text is not drawn in a fallback face. */
export async function loadCanvasFonts(): Promise<void> {
  const { sans, mono } = pageFonts();
  try {
    await Promise.all([
      document.fonts.load(`700 32px ${sans}`),
      document.fonts.load(`500 32px ${sans}`),
      document.fonts.load(`400 24px ${mono}`),
    ]);
  } catch {
    // Fallback fonts are fine.
  }
}

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const context = element.getContext("2d")!;
  return { element, context };
}

function toTexture(element: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Cuts text to fit a width, with an ellipsis. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** The window chrome every screen shares: a title bar with three dots and a title. */
function chrome(ctx: CanvasRenderingContext2D, w: number, h: number, title: string) {
  const { sans } = pageFonts();
  ctx.fillStyle = INK.bg;
  ctx.fillRect(0, 0, w, h);
  const bar = Math.round(h * 0.085);
  ctx.fillStyle = INK.panel;
  ctx.fillRect(0, 0, w, bar);
  ["#ff6b6b", INK.amber, INK.green].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(bar * 0.55 + i * bar * 0.5, bar / 2, bar * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = INK.muted;
  ctx.font = `600 ${Math.round(bar * 0.4)}px ${sans}`;
  ctx.textBaseline = "middle";
  ctx.fillText(fit(ctx, title, w * 0.7), bar * 2.4, bar / 2);
  return bar;
}

/** A soft round glow, white, to be tinted by a material colour. */
export function glowTexture(): THREE.CanvasTexture {
  const size = 128;
  const { element, context } = canvas(size, size);
  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.25, "rgba(255,255,255,0.55)");
  gradient.addColorStop(0.6, "rgba(255,255,255,0.12)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A layered architecture diagram, from the same data as the page's diagram. */
export function diagramTexture(architecture: Architecture, title: string, w = 1024, h = 640) {
  const { element, context: ctx } = canvas(w, h);
  const { sans, mono } = pageFonts();
  const bar = chrome(ctx, w, h, `${title}: architecture`);
  const layers = architecture.layers.slice(0, 6);
  const top = bar + h * 0.05;
  const rowH = (h - top - h * 0.04) / layers.length;
  const labelW = w * 0.2;
  const left = w * 0.05;
  const right = w * 0.96;

  layers.forEach((layer, row) => {
    const y = top + row * rowH;
    const boxH = rowH * 0.62;
    const boxY = y + (rowH - boxH) / 2;
    ctx.fillStyle = INK.muted;
    ctx.font = `400 ${Math.round(rowH * 0.17)}px ${mono}`;
    ctx.textBaseline = "middle";
    ctx.fillText(fit(ctx, layer.label.toUpperCase(), labelW - 16), left, boxY + boxH / 2);

    const nodes = layer.nodes.slice(0, 4);
    const gap = w * 0.014;
    const nodeW = (right - left - labelW - gap * (nodes.length - 1)) / nodes.length;
    nodes.forEach((node, i) => {
      const x = left + labelW + i * (nodeW + gap);
      roundRect(ctx, x, boxY, nodeW, boxH, boxH * 0.2);
      ctx.fillStyle = INK.panel;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = row === 0 ? INK.amber : INK.panelEdge;
      ctx.stroke();
      ctx.fillStyle = INK.text;
      ctx.font = `600 ${Math.round(boxH * 0.3)}px ${sans}`;
      ctx.textAlign = "center";
      ctx.fillText(fit(ctx, node.name, nodeW - 20), x + nodeW / 2, boxY + boxH / 2);
      ctx.textAlign = "left";
    });

    if (row < layers.length - 1) {
      // The connector from this layer to the next.
      const x = left + labelW + (right - left - labelW) / 2;
      ctx.strokeStyle = INK.amber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, boxY + boxH);
      ctx.lineTo(x, boxY + boxH + (rowH - boxH));
      ctx.stroke();
    }
  });
  return toTexture(element);
}

/** A code file with light syntax colouring, from a project's own snippet. */
export function codeTexture(filename: string, code: string, w = 1024, h = 640) {
  const { element, context: ctx } = canvas(w, h);
  const { mono } = pageFonts();
  const bar = chrome(ctx, w, h, filename);
  const lines = code.split("\n").slice(0, 22);
  const size = Math.round(Math.min(26, (h - bar - 40) / Math.max(lines.length, 12) / 1.45));
  ctx.font = `400 ${size}px ${mono}`;
  ctx.textBaseline = "top";
  lines.forEach((line, i) => {
    const y = bar + 24 + i * size * 1.45;
    ctx.fillStyle = INK.muted;
    ctx.fillText(String(i + 1).padStart(2, " "), 22, y);
    const trimmed = line.trimStart();
    ctx.fillStyle =
      trimmed.startsWith("#") || trimmed.startsWith("//")
        ? INK.muted
        : /^[\w-]+:/.test(trimmed)
          ? INK.blue
          : /["'].*["']/.test(trimmed)
            ? INK.amber
            : INK.text;
    ctx.fillText(fit(ctx, line, w - 110), 80, y);
  });
  return toTexture(element);
}

/** Before-and-after figures. */
function metricTexture(
  items: { label: string; before: string; after: string }[],
  w = 1024,
  h = 640,
) {
  const { element, context: ctx } = canvas(w, h);
  const { sans } = pageFonts();
  const bar = chrome(ctx, w, h, "Results");
  items.slice(0, 3).forEach((item, i) => {
    const y = bar + 70 + i * 160;
    ctx.fillStyle = INK.muted;
    ctx.font = `500 30px ${sans}`;
    ctx.fillText(fit(ctx, item.label, w - 120), 60, y);
    ctx.fillStyle = INK.text;
    ctx.font = `800 64px ${sans}`;
    ctx.fillText(`${item.before}  →  ${item.after}`, 60, y + 70);
  });
  return toTexture(element);
}

const loader = new THREE.TextureLoader();

/** The texture for a project's visual: its real screenshot, or its diagram or code drawn. */
export function projectTexture(visual: ProjectVisual | undefined, title: string, small = false) {
  const w = small ? 640 : 1024;
  const h = small ? 400 : 640;
  if (!visual) return null;
  switch (visual.type) {
    case "screenshot": {
      const texture = loader.load(`${visual.src}-${small ? 640 : 1280}.webp`);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      return texture;
    }
    case "diagram":
      return diagramTexture(visual.architecture, title, w, h);
    case "code":
      return codeTexture(visual.filename, visual.code, w, h);
    case "metric":
      return metricTexture(visual.items, w, h);
  }
}

/** A tall strip of abstract code (coloured bars), scrolled on the workspace monitor. */
export function codeStripTexture() {
  const w = 512;
  const h = 1024;
  const { element, context: ctx } = canvas(w, h);
  ctx.fillStyle = INK.bg;
  ctx.fillRect(0, 0, w, h);
  const colours = [INK.blue, INK.text, INK.muted, INK.amber, INK.green];
  let indent = 0;
  // A fixed sequence, so every visit draws the same screen.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 18; y < h - 12; y += 26) {
    if (random() < 0.12) continue;
    indent = Math.max(0, Math.min(4, indent + (random() < 0.3 ? 1 : random() < 0.3 ? -1 : 0)));
    let x = 28 + indent * 26;
    const words = 1 + Math.floor(random() * 4);
    for (let i = 0; i < words && x < w - 40; i++) {
      const length = 30 + random() * 120;
      ctx.fillStyle = colours[Math.floor(random() * colours.length)]!;
      ctx.globalAlpha = 0.85;
      roundRect(ctx, x, y, Math.min(length, w - 30 - x), 10, 5);
      ctx.fill();
      x += length + 14;
    }
  }
  ctx.globalAlpha = 1;
  const texture = toTexture(element);
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** A terminal running the everyday commands of building and shipping software. */
export function terminalTexture() {
  const w = 640;
  const h = 420;
  const { element, context: ctx } = canvas(w, h);
  const { mono } = pageFonts();
  const bar = chrome(ctx, w, h, "terminal");
  const lines: [string, string][] = [
    [INK.green, "$ npm run build"],
    [INK.muted, "  compiled successfully"],
    [INK.green, "$ docker build -t app ."],
    [INK.muted, "  image built"],
    [INK.green, "$ kubectl apply -k k8s/"],
    [INK.muted, "  deployment configured"],
    [INK.green, "$ kubectl get pods"],
    [INK.blue, "  api-7d9f   1/1   Running"],
    [INK.amber, "$ _"],
  ];
  ctx.font = `400 22px ${mono}`;
  ctx.textBaseline = "top";
  lines.forEach(([color, text], i) => {
    ctx.fillStyle = color;
    ctx.fillText(text, 26, bar + 22 + i * 34);
  });
  return toTexture(element);
}

/** Floating panels around the workspace: a pipeline, a chart and a service map. */
export function panelTexture(kind: "pipeline" | "chart" | "services") {
  const w = 512;
  const h = 320;
  const { element, context: ctx } = canvas(w, h);
  const { sans, mono } = pageFonts();
  roundRect(ctx, 4, 4, w - 8, h - 8, 26);
  ctx.fillStyle = "rgba(10,20,40,0.82)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(125,157,255,0.55)";
  ctx.stroke();
  ctx.fillStyle = INK.muted;
  ctx.font = `400 20px ${mono}`;
  ctx.textBaseline = "middle";

  if (kind === "pipeline") {
    ctx.fillText("PIPELINE", 30, 40);
    const steps = ["build", "test", "scan", "deploy"];
    steps.forEach((step, i) => {
      const x = 62 + i * 128;
      ctx.strokeStyle = i < 3 ? INK.amber : INK.panelEdge;
      ctx.lineWidth = 4;
      if (i < steps.length - 1) {
        ctx.beginPath();
        ctx.moveTo(x + 26, 150);
        ctx.lineTo(x + 102, 150);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, 150, 26, 0, Math.PI * 2);
      ctx.fillStyle = i < 3 ? "rgba(255,180,91,0.18)" : INK.panel;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK.text;
      ctx.font = `600 20px ${sans}`;
      ctx.textAlign = "center";
      ctx.fillText(step, x, 215);
      ctx.textAlign = "left";
    });
  } else if (kind === "chart") {
    ctx.fillText("REQUESTS / MIN", 30, 40);
    const values = [0.35, 0.5, 0.42, 0.66, 0.58, 0.8, 0.72, 0.9, 0.78, 0.86];
    values.forEach((value, i) => {
      const x = 36 + i * 45;
      const barH = value * 190;
      ctx.fillStyle = i === values.length - 2 ? INK.amber : INK.blue;
      ctx.globalAlpha = 0.85;
      roundRect(ctx, x, 280 - barH, 28, barH, 6);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else {
    ctx.fillText("SERVICES", 30, 40);
    const nodes: [number, number, string][] = [
      [256, 110, "gateway"],
      [120, 220, "auth"],
      [256, 240, "tasks"],
      [392, 220, "web"],
    ];
    ctx.strokeStyle = INK.amber;
    ctx.lineWidth = 3;
    for (const [x, y] of nodes.slice(1)) {
      ctx.beginPath();
      ctx.moveTo(256, 130);
      ctx.lineTo(x, y - 20);
      ctx.stroke();
    }
    for (const [x, y, name] of nodes) {
      roundRect(ctx, x - 62, y - 22, 124, 44, 12);
      ctx.fillStyle = INK.panel;
      ctx.fill();
      ctx.strokeStyle = INK.panelEdge;
      ctx.stroke();
      ctx.fillStyle = INK.text;
      ctx.font = `600 20px ${sans}`;
      ctx.textAlign = "center";
      ctx.fillText(name, x, y);
      ctx.textAlign = "left";
    }
  }
  return toTexture(element);
}

/** A generic interface layout, for the illustration of an adapting interface. */
export function interfaceTexture(variant: number) {
  const w = 512;
  const h = 336;
  const { element, context: ctx } = canvas(w, h);
  roundRect(ctx, 3, 3, w - 6, h - 6, 22);
  ctx.fillStyle = "rgba(12,24,48,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(125,157,255,0.6)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = INK.panelEdge;
  roundRect(ctx, 24, 22, w - 48, 34, 10);
  ctx.fill();
  const columns = variant % 2 === 0 ? 2 : 3;
  const cardW = (w - 48 - (columns - 1) * 16) / columns;
  for (let i = 0; i < columns * 2; i++) {
    const x = 24 + (i % columns) * (cardW + 16);
    const y = 76 + Math.floor(i / columns) * 124;
    roundRect(ctx, x, y, cardW, 108, 12);
    ctx.fillStyle = INK.panel;
    ctx.fill();
    ctx.fillStyle = INK.muted;
    roundRect(ctx, x + 14, y + 16, cardW * 0.6, 12, 6);
    ctx.fill();
    roundRect(ctx, x + 14, y + 38, cardW * 0.4, 10, 5);
    ctx.fill();
  }
  // The one highlighted element: a hint, offered where it is needed.
  const hint = variant % (columns * 2);
  const hx = 24 + (hint % columns) * (cardW + 16);
  const hy = 76 + Math.floor(hint / columns) * 124;
  roundRect(ctx, hx + 14, hy + 66, 92, 28, 14);
  ctx.fillStyle = INK.amber;
  ctx.fill();
  return toTexture(element);
}

/** A small dark label with one or two lines, for names in the scene. */
export function labelTexture(title: string, detail?: string) {
  const { sans, mono } = pageFonts();
  const scale = 2;
  const probe = canvas(10, 10).context;
  probe.font = `700 ${22 * scale}px ${sans}`;
  const titleW = probe.measureText(title).width;
  probe.font = `400 ${15 * scale}px ${mono}`;
  const detailW = detail ? probe.measureText(detail).width : 0;
  const w = Math.ceil(Math.max(titleW, detailW) + 44 * scale);
  const h = (detail ? 76 : 50) * scale;
  const { element, context: ctx } = canvas(w, h);
  roundRect(ctx, 2, 2, w - 4, h - 4, 14 * scale);
  ctx.fillStyle = "rgba(10,20,40,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,180,91,0.7)";
  ctx.lineWidth = 2 * scale;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK.text;
  ctx.font = `700 ${22 * scale}px ${sans}`;
  ctx.fillText(title, 22 * scale, (detail ? 28 : 25) * scale);
  if (detail) {
    ctx.fillStyle = INK.amber;
    ctx.font = `400 ${15 * scale}px ${mono}`;
    ctx.fillText(detail, 22 * scale, 54 * scale);
  }
  const texture = toTexture(element);
  return { texture, aspect: w / h };
}
