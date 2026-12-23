import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { profile } from "@/content/profile";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SmoothScroll } from "@/components/navigation/SmoothScroll";
import { PointerCursor } from "@/components/pointer/PointerCursor";
import { PointerSpotlight } from "@/components/pointer/PointerSpotlight";
import {
  siteDescription,
  siteLanguage,
  siteName,
  siteOgLocale,
  siteTitle,
  siteUrl,
} from "@/lib/site";
import { ogImage } from "@/lib/og";
import { themeScript } from "@/lib/theme";
import "./globals.css";

// Both fonts are preloaded and use font-display: optional. On a normal
// connection they arrive before the first paint. On a slow first visit the
// page keeps its metric-matched fallback for that view rather than swapping
// mid-read, which would move the large hero text (a layout shift). The
// fonts are cached for every later page.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "optional",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  // Kickers, chips and code use the regular weight only, so load one static weight.
  weight: "400",
  variable: "--font-jetbrains-mono",
  display: "optional",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteTitle, template: `%s | ${profile.name}` },
  description: siteDescription,
  applicationName: `${profile.name} portfolio`,
  authors: [{ name: profile.name, url: siteUrl }],
  creator: profile.name,
  keywords: [
    "Nadeesha Medagama",
    "software engineering",
    "portfolio",
    "University of Kelaniya",
    "full-stack developer",
    "DevOps",
    "cloud",
    "Kubernetes",
    "RAG",
    "Sri Lanka",
  ],
  openGraph: {
    type: "website",
    siteName: `${siteName} portfolio`,
    locale: siteOgLocale,
    url: "/",
    title: siteTitle,
    description: siteDescription,
    images: [ogImage("home.png", `${profile.name}, ${profile.role}`)],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [ogImage("home.png", `${profile.name}, ${profile.role}`)],
  },
  formatDetection: { telephone: false, email: false, address: false },
  // Search Console and Bing Webmaster Tools ownership tags, set as environment
  // variables in Vercel. Nothing is rendered while they are unset.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION && { google: process.env.GOOGLE_SITE_VERIFICATION }),
    ...(process.env.BING_SITE_VERIFICATION && {
      other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION },
    }),
  },
};

export const viewport: Viewport = {
  // Matches the header background in each theme.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1528" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang={siteLanguage}
      // The head script sets data-theme and data-experience before React hydrates.
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body id="top">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-accent px-4 py-3 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SmoothScroll />
        <Sidebar />
        <MobileHeader />
        {/* Room for the slim rail on large screens. The home page's 3D world sits behind this. */}
        <div className="above-world min-w-0 lg:pl-20">
          <PointerSpotlight />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <SiteFooter />
        </div>
        <PointerCursor />
      </body>
    </html>
  );
}
