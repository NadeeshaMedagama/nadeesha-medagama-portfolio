import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";
import { logoSvg } from "@/lib/brand";

/**
 * Social-sharing cards (Open Graph and Twitter), rendered once at build time
 * in the light theme's colours. The OG renderer reads WOFF or TTF, not WOFF2,
 * so the fonts come from the static @fontsource files rather than next/font.
 */

export const ogSize = { width: 1200, height: 630 };

/** Metadata entry for a generated card. `path` is the file under /og/. */
export function ogImage(path: string, alt: string) {
  return { url: `/og/${path}`, ...ogSize, alt, type: "image/png" };
}

const BG = "#F6F8FB";
const SURFACE = "#FFFFFF";
const FG = "#0E1A2B";
const MUTED = "#4A5870";
const RULE = "#E2E7EF";
const ACCENT = "#1E46C2";
const ACCENT_SOFT = "#E8EEFC";

function fontFile(file: string) {
  return readFile(
    join(process.cwd(), "node_modules", "@fontsource", "plus-jakarta-sans", "files", file),
  );
}

async function fonts() {
  const [bold, semibold, medium] = await Promise.all([
    fontFile("plus-jakarta-sans-latin-800-normal.woff"),
    fontFile("plus-jakarta-sans-latin-600-normal.woff"),
    fontFile("plus-jakarta-sans-latin-500-normal.woff"),
  ]);
  return [
    { name: "Jakarta", data: bold, weight: 800 as const, style: "normal" as const },
    { name: "Jakarta", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Jakarta", data: medium, weight: 500 as const, style: "normal" as const },
  ];
}

/** The N logo. The solid version: a shared card is often shown at half size or less. */
function Logo() {
  const svg = logoSvg({ version: "solid", shape: "circle" });
  return (
    // eslint-disable-next-line @next/next/no-img-element -- rendered by the OG image renderer, not the browser.
    <img
      src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`}
      width={72}
      height={72}
      alt=""
    />
  );
}

function Pill({ children }: { children: string }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "8px 18px",
        borderRadius: 999,
        border: `1px solid ${RULE}`,
        background: SURFACE,
        fontSize: 22,
        fontWeight: 500,
        color: FG,
      }}
    >
      {children}
    </div>
  );
}

/** The home-page card: name, role, areas of work, and the photo. */
export async function renderProfileCard() {
  const portrait = await readFile(
    join(process.cwd(), "public", "images", "profile", "nadeesha-medagama-og.jpg"),
  );
  const src = `data:image/jpeg;base64,${portrait.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: BG,
        color: FG,
        fontFamily: "Jakarta",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          padding: "56px 0 56px 64px",
        }}
      >
        <Logo />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, letterSpacing: -2.5 }}>
            {profile.name}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontSize: 32,
              fontWeight: 600,
              color: ACCENT,
            }}
          >
            {profile.role}
          </div>
          <div
            style={{ display: "flex", marginTop: 6, fontSize: 28, fontWeight: 500, color: MUTED }}
          >
            {profile.university}, {profile.location}
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, maxWidth: 640 }}>
          {profile.disciplines.map((discipline) => (
            <Pill key={discipline}>{discipline}</Pill>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", padding: "48px 56px 48px 24px" }}>
        <div
          style={{
            display: "flex",
            padding: 10,
            borderRadius: 36,
            background: ACCENT_SOFT,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by the OG image renderer, not the browser */}
          <img
            src={src}
            width={380}
            height={500}
            alt=""
            style={{ objectFit: "cover", borderRadius: 28 }}
          />
        </div>
      </div>
    </div>,
    { ...ogSize, fonts: await fonts() },
  );
}

/** A case-study card: the project title, its category and subtitle, and the author. */
export async function renderCaseStudyCard(project: {
  title: string;
  category: string;
  subtitle?: string;
  summary: string;
}) {
  const titleSize = project.title.length > 22 ? 76 : 96;
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        background: BG,
        color: FG,
        padding: "56px 64px",
        fontFamily: "Jakarta",
        borderTop: `12px solid ${ACCENT}`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Logo />
        <div
          style={{
            display: "flex",
            padding: "8px 18px",
            borderRadius: 999,
            background: ACCENT_SOFT,
            color: ACCENT,
            fontSize: 22,
            fontWeight: 600,
          }}
        >
          Case study, {project.category}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: titleSize,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2.5,
          }}
        >
          {project.title}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 32,
            fontWeight: 500,
            lineHeight: 1.35,
            color: MUTED,
            maxWidth: 1000,
          }}
        >
          {project.subtitle ?? project.summary}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 24, fontWeight: 600, color: FG }}>
        {profile.name}
      </div>
    </div>,
    { ...ogSize, fonts: await fonts() },
  );
}
