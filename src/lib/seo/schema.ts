import type {
  Article,
  BreadcrumbList,
  CreativeWork,
  Graph,
  IdReference,
  ImageObject,
  OrganizationRole,
  Person,
  ProfilePage,
  SoftwareSourceCode,
  Thing,
  WebPage,
  WebSite,
} from "schema-dts";
import { community, education } from "@/content/education";
import { profile } from "@/content/profile";
import { skills } from "@/content/skills";
import { absoluteUrl, siteDescription, siteLanguage, siteName, siteUrl } from "@/lib/site";
import { portraits, type CaseStudySeoPage, type ProfileSeoPage, type SeoImage } from "./pages";

/**
 * The structured data (schema.org JSON-LD) for every page, built from the
 * content files. Types come from schema-dts, so a misspelt property or a value
 * of the wrong type fails `npm run typecheck`. `npm run seo:check` then checks
 * the built pages against the schema.org vocabulary and Google's rules.
 *
 * Conventions
 * - Each page has one @graph. Entities are linked with { "@id" } references,
 *   and every reference resolves on the same page.
 * - Shared entities (the person, the website, the portraits) are identical on
 *   every page; the check compares them.
 * - Every value is something the page shows, or a property of it (its URL,
 *   its dates). Nothing is typed here that a content file already holds.
 * - Only stable (core) schema.org terms are used. Credentials, for example, are
 *   still "pending" in schema.org 30.1, so certifications are not marked up.
 */

type PersonNode = Extract<Person, { "@type": "Person" }>;

export const ids = {
  website: absoluteUrl("/#website"),
  person: absoluteUrl("/#person"),
  profilePage: absoluteUrl("/#profilepage"),
  portraitSquare: absoluteUrl("/#portrait-square"),
  portraitTall: absoluteUrl("/#portrait"),
  page: (url: string) => `${url}#webpage`,
  article: (url: string) => `${url}#article`,
  work: (url: string) => `${url}#work`,
  breadcrumb: (url: string) => `${url}#breadcrumb`,
  image: (url: string, n: number) => `${url}#image-${n}`,
} as const;

const ref = (id: string): IdReference => ({ "@id": id });

/** Sri Lanka time (UTC+05:30, no daylight saving), where the pages are published. */
const PUBLISHED_TIME_ZONE = "+05:30";

/**
 * A day from the content files (YYYY-MM-DD) as the date and time Google reads
 * for dateCreated, datePublished and dateModified: the start of that day in
 * Sri Lanka. Google documents these as DateTime, and Search Console reports a
 * date alone as "Invalid datetime value".
 */
const dateTime = (day: string) => `${day}T00:00:00${PUBLISHED_TIME_ZONE}`;

function imageObject(id: string, image: SeoImage): ImageObject {
  return { "@type": "ImageObject", "@id": id, contentUrl: image.url, caption: image.alt };
}

function website(): WebSite {
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: absoluteUrl("/"),
    name: siteName,
    // Other names search engines may show for the site: its domain (no "www."),
    // the handle in it, and a descriptive one.
    alternateName: [
      ...new Set([
        new URL(siteUrl).hostname.replace(/^www\./, ""),
        profile.handle,
        `${siteName} portfolio`,
      ]),
    ],
    description: siteDescription,
    inLanguage: siteLanguage,
    publisher: ref(ids.person),
  };
}

/** Hands-on skills and the disciplines in the hero: all shown on the home page. */
function knowsAbout(): string[] {
  const handsOn = skills.flatMap((group) =>
    group.items.filter((item) => item.level === "hands-on").map((item) => item.name),
  );
  return [...new Set([...profile.disciplines, ...handsOn])];
}

function person(): Person {
  const [givenName, ...rest] = profile.name.split(" ");
  const studying = education.filter((entry) => entry.period.includes("Present"));
  const completed = education.filter((entry) => !entry.period.includes("Present"));
  const memberships: OrganizationRole[] = community.map((entry) => ({
    "@type": "OrganizationRole",
    roleName: entry.role,
    memberOf: { "@type": "Organization", name: entry.organisation },
  }));

  return {
    "@type": "Person",
    "@id": ids.person,
    name: profile.name,
    alternateName: profile.handle,
    givenName,
    familyName: rest.join(" "),
    description: profile.intro,
    url: absoluteUrl("/"),
    image: [ref(ids.portraitSquare), ref(ids.portraitTall)],
    email: `mailto:${profile.email}`,
    jobTitle: profile.role,
    affiliation: studying.map((entry) => ({
      "@type": "CollegeOrUniversity",
      name: entry.institution,
    })),
    alumniOf: completed.map((entry) => ({
      "@type": "EducationalOrganization",
      name: entry.institution,
    })),
    // schema-dts types memberOf without Roles; schema.org allows a Role in place of any value.
    memberOf: memberships as unknown as PersonNode["memberOf"],
    address: { "@type": "PostalAddress", addressCountry: "LK" },
    knowsAbout: knowsAbout(),
    // Every profile in Nadeesha's name, so search engines tie them to one person.
    // Instagram and Facebook are linked only from the footer, but are listed here
    // (Nadeesha's choice, 23 December 2026).
    sameAs: [
      profile.social.github,
      profile.social.linkedin,
      profile.social.medium,
      profile.social.instagram,
      profile.social.facebook,
    ],
  };
}

/** The person and their portraits: needed on every page that names them as author. */
function personNodes(): Thing[] {
  return [
    person(),
    imageObject(ids.portraitSquare, portraits.square),
    imageObject(ids.portraitTall, portraits.tall),
  ];
}

export function profilePageGraph(page: ProfileSeoPage): Graph {
  const profilePage: ProfilePage = {
    "@type": "ProfilePage",
    "@id": ids.profilePage,
    url: page.url,
    name: page.title,
    description: page.description,
    isPartOf: ref(ids.website),
    mainEntity: ref(ids.person),
    primaryImageOfPage: ref(ids.portraitSquare),
    dateCreated: dateTime(page.published),
    dateModified: dateTime(page.updated),
    inLanguage: siteLanguage,
  };
  return { "@context": "https://schema.org", "@graph": [profilePage, website(), ...personNodes()] };
}

/** The languages in a project's stack, as listed under Skills > Languages. */
function programmingLanguages(stack: string[]): string[] {
  const languages = new Set(
    skills.find((group) => group.name === "Languages")?.items.map((item) => item.name) ?? [],
  );
  return stack.filter((item) => languages.has(item));
}

function work(page: CaseStudySeoPage): SoftwareSourceCode | CreativeWork {
  const { project } = page;
  const repo = project.links.find((link) => link.kind === "repo");
  // Personal projects are Nadeesha's own; team and lab work credits them as a contributor.
  const credit = project.context.startsWith("Personal")
    ? { creator: ref(ids.person) }
    : { contributor: ref(ids.person) };
  const base = {
    "@id": ids.work(page.url),
    name: project.title,
    description: project.summary,
    ...credit,
  };
  if (!repo) return { "@type": "CreativeWork", ...base };
  const languages = programmingLanguages(project.stack);
  return {
    "@type": "SoftwareSourceCode",
    ...base,
    codeRepository: repo.href,
    ...(languages.length > 0 && { programmingLanguage: languages }),
  };
}

export function caseStudyGraph(page: CaseStudySeoPage): Graph {
  const { project, url } = page;
  // The screenshot first when there is one: it shows the work itself.
  const images = [...page.images, page.card].map((image, n) =>
    imageObject(ids.image(url, n + 1), image),
  );
  const imageRefs = images.map((image) => ref(image["@id"] as string));

  const webPage: WebPage = {
    "@type": "WebPage",
    "@id": ids.page(url),
    url,
    name: page.title,
    description: page.description,
    isPartOf: ref(ids.website),
    breadcrumb: ref(ids.breadcrumb(url)),
    primaryImageOfPage: imageRefs[0],
    mainEntity: ref(ids.article(url)),
    datePublished: dateTime(page.published),
    dateModified: dateTime(page.updated),
    inLanguage: siteLanguage,
  };

  // Title and subtitle as one headline, unless that is longer than Google shows (110 characters).
  const fullHeadline = project.subtitle ? `${project.title}: ${project.subtitle}` : project.title;
  const article: Article = {
    "@type": "Article",
    "@id": ids.article(url),
    headline: fullHeadline.length <= 110 ? fullHeadline : project.title,
    description: page.description,
    mainEntityOfPage: ref(ids.page(url)),
    about: ref(ids.work(url)),
    author: ref(ids.person),
    publisher: ref(ids.person),
    image: imageRefs,
    datePublished: dateTime(page.published),
    dateModified: dateTime(page.updated),
    ...(project.stack.length > 0 && { keywords: project.stack.join(", ") }),
    inLanguage: siteLanguage,
  };

  // Matches the breadcrumb shown at the top of the page.
  const breadcrumb: BreadcrumbList = {
    "@type": "BreadcrumbList",
    "@id": ids.breadcrumb(url),
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Projects", item: absoluteUrl("/#projects") },
      { "@type": "ListItem", position: 3, name: project.title, item: url },
    ],
  };

  return {
    "@context": "https://schema.org",
    "@graph": [webPage, article, work(page), breadcrumb, ...images, website(), ...personNodes()],
  };
}

/** Serialise for a <script type="application/ld+json"> without allowing a closing tag. */
export function serializeJsonLd(data: Graph): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
