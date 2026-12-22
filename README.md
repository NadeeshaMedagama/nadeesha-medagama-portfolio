# Nadeesha Medagama, portfolio

The personal portfolio of Nadeesha Medagama, Software Engineering undergraduate at the
University of Kelaniya. It is a static site built with Next.js and hosted on Vercel at
<https://nadeesha-medagama.vercel.app>.

## Stack

- Next.js 16 (App Router) with `output: "export"`: the build is plain HTML, CSS and JS in `out/`
- React 19 and TypeScript (strict)
- Tailwind CSS 4, configured in CSS (`src/app/globals.css`)
- Plus Jakarta Sans and JetBrains Mono, self-hosted through `next/font`
- Playwright and axe-core for end-to-end and accessibility tests
- schema-dts and a schema.org validator for the structured data (see [SEO and structured data](#seo-and-structured-data))

There is no server, database or form. Contact is by email and links.

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev          # http://localhost:3000
```

## Scripts

| Script                   | What it does                                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`            | Development server                                                                                                    |
| `npm run build`          | Static export to `out/`, then the SEO check (the build fails on any problem)                                          |
| `npm run preview`        | Serves `out/` on port 4173, with Vercel-like routing, compression and headers                                         |
| `npm run seo:check`      | Checks the built site's SEO and structured data                                                                       |
| `npm run seo:dashboard`  | Opens the local schema and SEO dashboard (`seo-report/index.html`)                                                    |
| `npm run seo:vocabulary` | Refreshes the pinned schema.org vocabulary the check uses                                                             |
| `npm run check:live`     | Checks a running copy of the site over HTTP, for example `npm run check:live -- https://nadeesha-medagama.vercel.app` |
| `npm run typecheck`      | TypeScript, no output                                                                                                 |
| `npm run lint`           | ESLint (Next.js core web vitals and TypeScript rules)                                                                 |
| `npm run format`         | Prettier, including Tailwind class order                                                                              |
| `npm test`               | Playwright tests against `out/` (build first); `test:e2e` is the same                                                 |
| `npm run check`          | Typecheck, lint, format check, build and tests, in that order                                                         |
| `npm run images`         | Rebuilds the profile images from `docs/` and every icon from the vector logo                                          |
| `npm run screenshots`    | Captures project screenshots from their live deployments                                                              |

The tests use the installed Google Chrome on your own machine and Playwright's
Chromium in CI. To use Playwright's Chromium locally, install it once with
`npx playwright install chromium` and run `PW_CHANNEL= npm test`. For screenshots,
set `PW_CHANNEL=chrome` to use the installed Chrome.

## Editing content

All text lives in `src/content/`, typed by `src/types/content.ts`. Components never
contain copy about Nadeesha, so most updates touch one file.

| File                        | Holds                                                      |
| --------------------------- | ---------------------------------------------------------- |
| `src/content/profile.ts`    | Name, role, introduction, biography, links, CV, principles |
| `src/content/experience.ts` | Roles, newest first                                        |
| `src/content/projects.ts`   | Projects, case studies and the archive table               |
| `src/content/skills.ts`     | Skill groups, marked hands-on or working knowledge         |
| `src/content/education.ts`  | Education, certifications and community roles              |
| `src/content/articles.ts`   | Medium articles, newest first                              |
| `src/content/seo.ts`        | Each page's search description and dates                   |

Rules the content follows:

- **Nothing is invented.** Every fact has a source, noted in a comment above it. If a
  fact is not verified, leave the field out: the UI omits empty sections rather than
  showing placeholders.
- **Case studies are optional.** A project gets a page under `/projects/<slug>/` only
  when it has a `caseStudy`. Each case-study section renders only if it has content.
- **Lessons are quoted, not written.** `lessons` appear only where Nadeesha wrote them
  in a published article, with `lessonsSource` pointing to it.
- **Confidential work stays high level.** WSO2 work is described from its public
  repository only. AdaptUI is described without results, metrics or private links.
- **Short roles stay in Experience.** The Ranga Technologies internship (PineGen AI)
  appears only as an Experience entry, with no project card or case study.

### Adding a project

1. Add an entry to `projects` in `src/content/projects.ts`.
2. Choose a `visual`: a `screenshot` of a live deployment, a `diagram` (layers and
   nodes), a short `code` excerpt, or measured `metric` results. Or leave it out.
3. For a screenshot, add the slug and URL to `TARGETS` in
   `scripts/capture-project-screenshots.mjs`, run `npm run screenshots`, and look at the
   image before publishing: a broken deployment captures as an error page.
4. Add a `caseStudy` if there is enough verified material. The page, its sitemap
   entry, its structured data and its social image are generated from it. Give it an
   entry in `src/content/seo.ts` (the build fails without one) and add the slug to
   `CASE_STUDIES` in `tests/helpers.ts`.

### Replacing the CV or photo

- CV: the site links to the CV on Google Drive (`cv.href` in `src/content/profile.ts`).
  To update it, replace the file in Drive keeping the same link, or change `cv.href`.
  The file must stay shared as "Anyone with the link can view".
- Photo: replace `docs/nadeeshamedagama.jpeg` and run `npm run images`. `docs/` is
  ignored by git, so the original photo and CV stay on this machine.

## Project structure

```
src/
  app/                 routes: home, case studies, 404, sitemap, robots, manifest, OG images
  components/
    layout/            sidebar, mobile header and menu, navigation, theme toggle, footer
    sections/          home-page sections
    projects/          project rows, cards, archive, diagrams, code and metric figures
    case-study/        case-study header, body and next link
    ui/                shared primitives
  content/             all site copy (see above)
  lib/                 site constants, social-image rendering, theme script
    seo/               SEO registry, metadata, structured data (schema.org)
  types/               content types
scripts/               preview server, security headers, nginx config, image and screenshot tools
  seo/                 SEO check, dashboard, schema.org vocabulary and validator
  docker/              container smoke test
tests/                 Playwright end-to-end and accessibility tests
  fixtures/seo-site/   a small example site for the SEO check's standard mode
public/                images
action.yml             the SEO check as a GitHub Action (Marketplace)
Dockerfile             the site as an nginx container image
.github/               workflows, Dependabot and Copilot review instructions
```

## Design

The direction is formal and quiet: a fixed sidebar on desktop, plain white and
deep-blue surfaces, and one typeface doing most of the work.

- **Type.** Plus Jakarta Sans for headings and reading text, with JetBrains Mono only
  for technology chips and code.
- **Colour.** One deep-blue accent: `#1E46C2` in the light theme (7.3:1 on the page
  background) and `#8AACFF` in the dark theme (8.4:1). Every text and background pair
  meets WCAG AA.
- **Theme.** Every colour is a semantic variable (`bg`, `surface`, `sunken`, `fg`,
  `muted`, `rule`, `accent` and so on) defined once for light and once for dark in
  `src/app/globals.css`. No section has a fixed colour scheme, so the whole page
  follows the chosen theme. A test checks this on every page type.
- Light is the default theme. The choice is stored in `localStorage` and applied before
  first paint.
- **Logo.** The N logo in a double ring, redrawn as vectors from `docs/icon.png` in
  `src/lib/brand.ts`. It has two versions, like optical sizes: the outlined original,
  which needs about 72 device pixels, and a solid N for small sizes. The sidebar and
  header show the original on high-resolution screens and the solid N on standard
  ones. The tab icon, `favicon.ico` and sharing cards use the solid N; the home-screen
  and app icons the original. After changing `brand.ts`, run `npm run images`.
- **Layout.** From 1024 px a sticky sidebar holds the logo, navigation, CV button,
  profile links and theme toggle. Below that, a compact header opens a full-screen menu.
- The portrait is shown in colour. There is no animation that plays on its own.

## SEO and structured data

Search metadata and structured data are managed in one place and checked on every
build.

**How it fits together**

- `src/lib/seo/pages.ts` is the registry: every page search engines may index, with
  its title, description, dates and images. The page metadata, the JSON-LD, the
  sitemap and `/llms.txt` are all generated from it, so they cannot disagree.
- `src/lib/seo/schema.ts` builds each page's schema.org graph from the content files,
  typed with `schema-dts`. The home page is a `ProfilePage` about a `Person`, with the
  `WebSite`. Each case study is a `WebPage` with an `Article`, the project as
  `SoftwareSourceCode` (or `CreativeWork` without a public repository), a
  `BreadcrumbList` that matches the breadcrumb shown on the page, and its images.
- `src/lib/seo/metadata.ts` builds the head tags: canonical URL, robots directives
  (with large image previews), Open Graph (`profile` or `article`) and Twitter cards.

**What the check enforces** (`npm run seo:check`, run after every build, also on Vercel)

- Vocabulary: every type and property exists in schema.org's stable core (version
  pinned in `scripts/seo/schemaorg-vocabulary.json`), applies to its type, and every
  value has an allowed type. Pending terms are rejected, so certifications are not
  marked up until `EducationalOccupationalCredential` leaves "pending".
- Graph: one graph per page, every `@id` unique and absolute, every reference resolved
  on the same page, nothing disconnected, and shared entities (the person, the site)
  identical on every page.
- Google: the required and recommended properties for profile pages, articles,
  breadcrumbs and site names; images present and at least 50,000 pixels; dates in
  ISO 8601, in order and not in the future; no types that need prices or reviews.
- Agreement with the page: names, headlines and breadcrumbs are visible, `sameAs`
  profiles are linked, and the page node matches the title, description and canonical.
- Head tags, sitemap (dates match the structured data; images are on the page),
  robots.txt, llms.txt and the manifest.

**Day to day**

- Changed a page? Set its `updated` date in `src/content/seo.ts`.
- `npm run seo:dashboard` shows every page's tags, schemas and status, with links to
  Google's Rich Results Test for each live URL.
- To use a custom domain later, add it in Vercel and set `NEXT_PUBLIC_SITE_URL`.

## Quality checks

- **Tests** (`tests/`): page structure, metadata, JSON-LD, sitemap and robots; every
  internal link and anchor; external links open safely in a new tab; no horizontal
  overflow at 360, 390, 430, 768, 1024, 1440 and 1920 px; skip link, theme persistence,
  mobile menu focus handling and active navigation; axe WCAG 2.2 AA in both themes;
  every panel follows the chosen theme; Ranga Technologies appears only in Experience;
  the SEO audit finds no problems, and its standard mode passes a valid example site
  and catches planted errors; `vercel.json` and the Docker image's nginx send exactly
  the headers in `scripts/security-headers.mjs`; `docs/` is never uploaded, committed
  or sent to a Docker build.
- The preview server sends the production Content-Security-Policy, so a CSP violation
  fails the tests as a console error.

## Deploying to Vercel

The site deploys from GitHub through Vercel's GitHub connection, on the owner's
personal Vercel account (not a team). Each pull request gets a preview link and each
merge to `main` goes live in production. No Vercel token is stored in GitHub.

**Connecting the repository, once** (after it is on GitHub)

1. In Vercel, choose Add New, Project, and import the GitHub repository. Vercel asks
   to install its GitHub app with access to the repository.
2. Set the project name to `nadeesha-medagama`, so the address is
   `nadeesha-medagama.vercel.app`. The framework preset is Next.js and the root
   directory is `./`. Leave the build and install commands alone: `vercel.json` sets
   them.
3. Deploy. The production branch is `main`.

How it fits together:

- `vercel.json` sets the build (`npm ci`, then `npm run build`, which runs the SEO
  check, so a schema problem fails the deployment) and the security and cache
  headers. They must match `scripts/security-headers.mjs`; a test checks.
- `docs/` (the private CV, original photo and logo source) is in `.gitignore`, so it
  never reaches GitHub or Vercel. `.vercelignore` also keeps it out of uploads made
  with the Vercel CLI.
- Preview deployments are protected by Vercel Authentication and sent with
  `X-Robots-Tag: noindex`, so only production is indexed. Canonical URLs always point
  to production.
- After each production deployment the Deploy production check workflow tests the
  live site. Run the same check yourself with
  `npm run check:live -- https://nadeesha-medagama.vercel.app`.
- To undo a bad deployment, promote an earlier one in the Vercel dashboard (Instant
  Rollback). The live check runs again for it.

Environment variables (Project Settings, Environment Variables), all optional:

| Variable                   | Purpose                                                             |
| -------------------------- | ------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`     | Public origin for a custom domain (default: the vercel.app address) |
| `GOOGLE_SITE_VERIFICATION` | Search Console ownership tag (HTML tag method, content only)        |
| `BING_SITE_VERIFICATION`   | Bing Webmaster Tools ownership tag                                  |

**After going live**

1. Search Console: add the URL-prefix property `https://nadeesha-medagama.vercel.app/`,
   verify with the HTML tag (set `GOOGLE_SITE_VERIFICATION`, redeploy), then submit
   `sitemap.xml` and request indexing of the home page.
2. Run the Rich Results Test on the home page and one case study (links in the dashboard).
3. Check a share preview, for example with the LinkedIn Post Inspector.

`amplify.yml` and `customHttp.yml` are from the earlier AWS Amplify setup and are not
used by Vercel.

## CI/CD (GitHub Actions)

Vercel deploys the website: a preview for each pull request and production for each
merge to `main`. Releases publish the Docker images and the Marketplace action.
Pushing a version tag only makes a draft, and nothing is published until you publish
it.

| Workflow (file)                                        | When it runs                                    | What it does                                                                                                                       |
| ------------------------------------------------------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| CI/CD pipeline (`ci.yml`)                              | Pushes to main, pull requests, by hand, Release | Types, lint, formatting, build with the strict SEO check, end-to-end tests, action self-test, Docker image test, dependency review |
| CodeQL security analysis (`codeql.yml`)                | Pushes to main, pull requests, weekly           | Code scanning of the TypeScript and the workflows                                                                                  |
| Copilot code review (`copilot-review.yml`)             | A pull request opens or leaves draft            | Requests a Copilot review, guided by `.github/copilot-instructions.md`                                                             |
| Dependabot updates (`.github/dependabot.yml`)          | Weekly                                          | Pull requests for npm, GitHub Actions and Docker base image updates                                                                |
| Dependabot auto-merge (`dependabot-auto-merge.yml`)    | Dependabot pull requests                        | Auto-merges patch and minor npm and Actions updates once the required checks pass                                                  |
| Dependency updates (`dependency-updates.yml`)          | Weekly, by hand                                 | Refreshes the lock file, applies `npm audit fix`, updates the schema.org vocabulary, opens one pull request                        |
| Release (`release.yml`)                                | A `v*.*.*` tag is pushed                        | Checks the tag, runs CI, packages the site with checksums, creates a draft release                                                 |
| Deploy production check (`deploy-production.yml`)      | Vercel reports a production deployment, by hand | Checks the live site: every page, headers, cache rules, redirects, 404, site files                                                 |
| Publish images to Docker Hub (`publish-dockerhub.yml`) | A release is published, by hand                 | Pushes the nginx image for amd64 and arm64, with provenance and SBOM                                                               |
| Publish to GitHub Packages (`publish-ghcr.yml`)        | A release is published, by hand                 | Pushes the same image to `ghcr.io`, with a provenance attestation                                                                  |
| Publish Marketplace (`publish-marketplace.yml`)        | A release is published, by hand                 | Checks `action.yml`, runs the action, moves the major tag (`v1`)                                                                   |

Every third-party action is pinned to a commit SHA, every job has the least
permissions it needs, and pull requests from forks never run with secrets.

**Secrets and variables** (Settings, Secrets and variables, Actions)

| Name                   | Type     | Used by                | Value                                                                                                                |
| ---------------------- | -------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `DOCKERHUB_USERNAME`   | Secret   | Docker Hub             | Docker Hub user name                                                                                                 |
| `DOCKERHUB_TOKEN`      | Secret   | Docker Hub             | Docker Hub access token with read and write access                                                                   |
| `COPILOT_REVIEW_TOKEN` | Secret   | Copilot code review    | Fine-grained token with "Pull requests: read and write" on this repository, from an account with Copilot code review |
| `SITE_URL`             | Variable | CI, live check, images | Only for a custom domain; default `https://nadeesha-medagama.vercel.app`                                             |
| `DOCKERHUB_REPOSITORY` | Variable | Docker Hub             | Optional image name; default `<username>/nadeesha-medagama-portfolio`                                                |

Without its secret, Copilot code review skips with a notice and Docker Hub stops with
a clear error.

**Repository settings, once**

1. Make the repository public. The Marketplace lists only public actions, and CodeQL,
   and provenance attestations are free there.
2. Settings, General: tick "Allow auto-merge".
3. Settings, Actions, General: tick "Allow GitHub Actions to create and approve pull
   requests" (for Dependency updates).
4. Settings, Rules, Rulesets: a branch ruleset for `main` that requires a pull request
   and these status checks: `Types, lint and formatting`, `Build and SEO check`,
   `End-to-end tests`, `GitHub Action self-test`, `Docker image`,
   `Analyze (javascript-typescript)` and `Analyze (actions)`. Vercel deploys whatever
   reaches `main`, so this is what keeps unchecked changes out of production.
   Dependabot auto-merge waits for these checks and does nothing without them.
5. After the first image is published: in the `ghcr.io` package's settings, make it
   public if anyone should be able to pull it.
6. Settings, Security: turn on private vulnerability reporting, so reports reach you
   as described in [SECURITY.md](SECURITY.md).

**Making a release**

```bash
npm version 1.1.0 --no-git-tag-version   # bump package.json and the lock file, merge to main
git tag v1.1.0 && git push origin v1.1.0 # starts Release, which makes a draft
```

Then open Releases on GitHub, check the draft, tick "Publish this Action to the GitHub
Marketplace" if the action changed, and publish. Publishing publishes the images and
the action; the site itself is already live from `main`. The first Marketplace release needs two-factor
authentication and asks you to accept the Marketplace Developer Agreement.

## Docker

The image serves the static export with nginx as a non-root user on port 8080, with
the same security and cache headers as Vercel (`scripts/nginx-config.mjs` builds the
config from `scripts/security-headers.mjs`). HSTS and `upgrade-insecure-requests` are
only sent when a proxy in front sets `X-Forwarded-Proto: https`.

```bash
docker build -t portfolio .
docker run --rm -p 8080:8080 portfolio
scripts/docker/smoke-test.sh http://127.0.0.1:8080
```

Build for another address with `--build-arg NEXT_PUBLIC_SITE_URL=https://example.com`.
`.dockerignore` keeps `docs/`, secrets and local builds out of the build.

## The SEO check as a GitHub Action

`action.yml` makes the SEO check usable on any static site: Next.js exports, Astro,
Hugo, Jekyll, Eleventy or plain HTML. It runs on the built HTML, so it needs Node.js 20
or later on the runner and nothing else.

```yaml
- uses: actions/setup-node@v7
  with:
    node-version: 24
- run: npm ci && npm run build
- uses: NadeeshaMedagama/nadeesha-medagama-portfolio@v1
  with:
    directory: dist
    site-url: https://example.com
```

| Input           | Default                        | Meaning                                                                                                      |
| --------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `directory`     | `out`                          | Folder with the built site                                                                                   |
| `site-url`      | home page canonical            | The address every page must use                                                                              |
| `mode`          | `standard`                     | `standard`: broken markup and Google requirements are errors, recommendations warnings. `strict`: all errors |
| `require`       | `sitemap,robots`               | Site files that must exist: `sitemap`, `robots`, `llms`, `manifest`, `favicon`                               |
| `social-cards`  | `true`                         | Check Open Graph and Twitter tags                                                                            |
| `og-image-size` | empty (any)                    | Exact size for every `og:image`, such as `1200x630`                                                          |
| `error-pages`   | `/404.html,/404/,/_not-found/` | Error pages, not checked as pages                                                                            |
| `fail-on`       | `error`                        | `error`, `warning` or `never`                                                                                |
| `report-file`   | empty                          | Also write the full report as JSON                                                                           |

Outputs: `errors`, `warnings` and `pages`. Each problem becomes an annotation on the
file, and the job summary lists every page with its Google features.

Standard mode checks every type and property against the schema.org vocabulary, the
graph, Google's rules for profile pages, articles, breadcrumbs and site names, the head
tags, the sitemap (including sitemap indexes), robots.txt and the manifest. It skips
pages marked `noindex`, resolves clean URLs (`/about` for `about.html`) and accepts
JSON-LD as a single object, an array or a `@graph`. This site runs it in strict mode,
which is the same check as `npm run seo:check`.

## Security

See [SECURITY.md](SECURITY.md) for how to report a problem and what is in place.
`tests/scripts.spec.ts`, `tests/preview-server.spec.ts` and the hostile-page tests in
`tests/seo-standard.spec.ts` guard the fixes from the last security review.

## License

The code is released under the [MIT License](LICENSE), including the SEO check and
its GitHub Action. The personal content is not: the text in `src/content/`, the photos
and images in `public/images/`, and the logo and the icons made from it are copyright
Nadeesha Medagama, all rights reserved. See [NOTICE.md](NOTICE.md).
