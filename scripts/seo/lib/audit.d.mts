/** Types for audit.mjs, so the TypeScript tests can use it. */
export interface Issue {
  rule: string;
  message: string;
  at: string;
  level: "error" | "warning";
}
export interface PageReport {
  path: string;
  url: string;
  file: string;
  indexable: boolean;
  title: string;
  description: string;
  canonical: string;
  robots: string;
  image: string;
  features: string[];
  nodes: { id: string | null; label: string; types: string[] }[];
  jsonLd: unknown;
  updated?: string | null;
  issues: Issue[];
}
export interface SiteReport {
  origin: string;
  mode: "strict" | "standard";
  vocabularyVersion: string;
  generatedAt: string;
  pages: PageReport[];
  site: {
    issues: Issue[];
    sitemap: { files: string[]; urls: { loc: string; lastmod: string; images: string[] }[] };
    robots: string | null;
    llms: string | null;
  };
  entities: { id: string; types: string[]; pages: string[]; consistent: boolean }[];
  totals: {
    errors: number;
    warnings: number;
    pages: number;
    errorPages: number;
    entities: number;
    types: string[];
  };
}
export type SiteFile = "sitemap" | "robots" | "llms" | "manifest" | "favicon";
export interface AuditOptions {
  mode: "strict" | "standard";
  require: SiteFile[];
  socialCards: boolean;
  /** "1200x630", or "" for any size */
  ogImageSize: string;
  /** Paths of error pages; an entry ending in "/" matches everything below it. */
  errorPages: string[];
}
export const LIMITS: { title: [number, number]; description: [number, number] };
export const SITE_FILES: SiteFile[];
export const PROJECT_OPTIONS: Readonly<AuditOptions>;
export const STANDARD_OPTIONS: Readonly<AuditOptions>;
export function auditSite(options: {
  outDir: string;
  expectedOrigin?: string;
  env?: Record<string, string | undefined>;
  now?: Date;
  options?: Partial<AuditOptions>;
}): Promise<SiteReport>;
