import type { PageSeo } from "@/types/content";

/**
 * Search settings for each page: the description shown under the title in
 * search results, and the dates used in the structured data and the sitemap.
 *
 * - `description`: 50 to 160 characters, so search results show it whole. Each
 *   one restates the page's own summary; nothing is added that the page does
 *   not say.
 * - `published`: the day the page first went live. Never changes.
 * - `updated`: change it to today's date (YYYY-MM-DD) whenever the page's
 *   content changes. Search engines trust `updated` only while it is honest.
 *
 * `npm run seo:check` fails the build if a page is missing here, a description
 * is the wrong length, or a date is malformed or in the future.
 */

/** The day this version of the site was first published. */
const LAUNCH = "2026-12-22";

export const homeSeo: PageSeo = {
  description:
    "Software Engineering undergraduate at the University of Kelaniya and former Software Engineering Intern at WSO2. Projects and writing on cloud, DevOps and AI.",
  published: LAUNCH,
  updated: LAUNCH,
};

/** One entry per case study, keyed by the project's slug. */
export const caseStudySeo: Record<string, PageSeo> = {
  devchoreo: {
    description:
      "A RAG assistant that answers developer questions about WSO2 Choreo from its documentation, with streamed answers, cited sources and generated diagrams.",
    published: LAUNCH,
    updated: LAUNCH,
  },
  reposync: {
    description:
      "Six Spring Boot microservices that keep a Milvus knowledge base in sync with the READMEs and API definitions of a GitHub organisation, every day.",
    published: LAUNCH,
    updated: LAUNCH,
  },
  "sri-ko-lms": {
    description:
      "A MERN learning platform built by a team of four. I added the test suites and CI pipeline, fixed the security defects and rebuilt the support assistant.",
    published: LAUNCH,
    updated: LAUNCH,
  },
  "go-task-orchestrator": {
    description:
      "A Go API gateway, auth and task services and a Next.js frontend, packaged with multi-stage Docker builds and deployed to Kubernetes with Kustomize.",
    published: LAUNCH,
    updated: LAUNCH,
  },
  "adaptive-tasks-k8s": {
    description:
      "A Spring Boot, Next.js and PostgreSQL task manager on Kubernetes behind NGINX Ingress, with nine GitHub Actions workflows for testing and releases.",
    published: LAUNCH,
    updated: LAUNCH,
  },
  "branch-aware-ci": {
    description:
      "A Go command-line tool and GitHub Action that maps a branch to an environment and decides whether the workflow should deploy.",
    published: LAUNCH,
    updated: LAUNCH,
  },
  adaptui: {
    description:
      "A research framework at CogNet Lab that explores interfaces that adapt to the person and their context. I work on its pilot-study engineering.",
    published: LAUNCH,
    updated: LAUNCH,
  },
};
