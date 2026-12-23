/**
 * Content model for the portfolio.
 *
 * Every optional field is optional on purpose: when a fact has not been
 * verified, leave it out and the UI omits that part. Never fill a field with
 * placeholder text; a missing section is better than an invented one.
 */

export type LinkKind = "repo" | "live" | "article" | "diagram" | "post" | "certificate";

export interface ExternalLink {
  kind: LinkKind;
  /** Visible label, written as the action it performs. */
  label: string;
  href: string;
}

/** Icons for the facts at a glance; the components map each to a drawing. */
export type GlanceIcon = "education" | "experience" | "research" | "location";

export interface Profile {
  name: string;
  /** The short name Nadeesha also goes by, as in the domain: structured data only. */
  handle: string;
  initials: string;
  /** Primary professional identity, as on the CV. */
  role: string;
  university: string;
  location: string;
  email: string;
  /** The paragraph under the name in the hero. */
  intro: string;
  social: {
    github: string;
    linkedin: string;
    medium: string;
    /** Personal profiles: linked from the footer only, and listed in the JSON-LD sameAs. */
    instagram: string;
    facebook: string;
  };
  /** The CV, hosted on Google Drive so it can be replaced without a redeploy. */
  cv: { href: string; label: string };
  /** Areas of work, shown under the introduction. */
  disciplines: string[];
  bio: string[];
  glance: { term: string; detail: string; href?: string; icon: GlanceIcon }[];
  principles: { text: string; detail: string; source: { title: string; href: string } }[];
}

export interface Experience {
  id: string;
  organisation: string;
  unit?: string;
  role: string;
  /** Human-readable period, e.g. "Sep 2025 – Feb 2026". */
  period: string;
  /** ISO dates for structured data and the <time> element. */
  start: string;
  end?: string;
  duration?: string;
  summary: string;
  highlights: string[];
  stack: string[];
  links: (ExternalLink | { kind: "case-study"; label: string; slug: string })[];
}

export interface ArchitectureLayer {
  label: string;
  nodes: { name: string; detail?: string }[];
}

export interface Architecture {
  caption: string;
  layers: ArchitectureLayer[];
  note?: string;
}

export type ProjectVisual =
  | { type: "screenshot"; src: string; alt: string; width: number; height: number }
  | { type: "diagram"; architecture: Architecture }
  | { type: "code"; filename: string; code: string }
  | { type: "metric"; items: { label: string; before: string; after: string }[] };

export type ProjectCategory =
  "Industry" | "Research" | "Cloud & DevOps" | "AI & RAG" | "Full-stack";

export interface CaseStudy {
  overview: string[];
  problem?: string[];
  objectives?: string[];
  contribution?: { individual: string[]; team?: string[] };
  architecture?: Architecture;
  /** Ordered steps. Only for content that really is a sequence. */
  workflow?: { title: string; body: string }[];
  decisions?: { title: string; body: string }[];
  challenges?: { problem: string; fix: string }[];
  testing?: string[];
  results?: string[];
  metrics?: { label: string; before: string; after: string }[];
  lessons?: string[];
  lessonsSource?: { title: string; href: string };
  next?: string[];
  related?: ExternalLink[];
  /** Shown above the body, e.g. for unpublished research. */
  notice?: string;
}

export interface Project {
  slug: string;
  title: string;
  /** Short line under the title on case-study pages. */
  subtitle?: string;
  category: ProjectCategory;
  /** Where the work happened, e.g. "WSO2 internship". */
  context: string;
  period: string;
  summary: string;
  role: string;
  team: string;
  status: string;
  stack: string[];
  links: ExternalLink[];
  visual?: ProjectVisual;
  /** Featured projects get the large editorial rows on the home page. */
  featured?: boolean;
  caseStudy?: CaseStudy;
}

export interface ArchiveEntry {
  year: number;
  title: string;
  description: string;
  stack: string[];
  href: string;
  live?: string;
}

export type SkillLevel = "hands-on" | "working";

export interface SkillGroup {
  name: string;
  items: { name: string; level: SkillLevel }[];
  /** Project titles that show the hands-on skills in use. */
  evidence?: string[];
}

export interface Education {
  institution: string;
  qualification: string;
  period: string;
  detail?: string;
}

export interface Certification {
  name: string;
  issuer: string;
  year?: number;
  href?: string;
}

export interface Article {
  title: string;
  href: string;
  /** ISO date of publication on Medium. */
  date: string;
  topic: string;
  summary: string;
}

/** Search settings for one page. See src/content/seo.ts. */
export interface PageSeo {
  /** Shown under the title in search results: 50 to 160 characters. */
  description: string;
  /** The day the page first went live, YYYY-MM-DD. */
  published: string;
  /** The day the page's content last changed, YYYY-MM-DD. */
  updated: string;
}
