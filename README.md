# Nadeesha Medagama, portfolio

The personal portfolio of Nadeesha Medagama, Software Engineering undergraduate at the
University of Kelaniya. It is a static site built with Next.js and hosted on Vercel at
<https://www.nadeesham.dev> (the bare domain, `nadeesham.dev`, redirects there).

## Stack

- Next.js 16 (App Router) with `output: "export"`: the build is plain HTML, CSS and JS in `out/`
- React 19 and TypeScript (strict)
- Tailwind CSS 4, configured in CSS (`src/app/globals.css`)
- Three.js and React Three Fiber for the home page's 3D world, GSAP (with ScrollTrigger)
  for its scroll choreography, and Lenis for smooth scrolling with a mouse or trackpad
  (see [The immersive view](#the-immersive-view))
- Plus Jakarta Sans and JetBrains Mono, self-hosted through `next/font`
- Playwright and axe-core for end-to-end and accessibility tests
- schema-dts and a schema.org validator for the structured data (see [SEO and structured data](#seo-and-structured-data))
- The contact form: one Vercel function (`api/contact.ts`) that checks Cloudflare
  Turnstile and sends the message with Resend (see [Contact form](#contact-form))

There is no database. The contact form's function is the only server code; everything
else is static.

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev          # http://localhost:3000
```

`next dev` and the local preview have no `/api/contact`, so the contact form there
offers to send the message by email instead. Try the real form on a Vercel preview
deployment (see [Contact form](#contact-form)).

## Scripts

| Script                   | What it does                                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`            | Development server                                                                                                   |
| `npm run build`          | Static export to `out/`, then the SEO check (the build fails on any problem)                                         |
| `npm run preview`        | Serves `out/` on port 4173, with Vercel-like routing, compression and headers                                        |
| `npm run seo:check`      | Checks the built site's SEO and structured data                                                                      |
| `npm run seo:dashboard`  | Opens the local schema and SEO dashboard (`seo-report/index.html`)                                                   |
| `npm run seo:vocabulary` | Refreshes the pinned schema.org vocabulary the check uses                                                            |
| `npm run check:live`     | Checks a running copy of the site over HTTP, for example `npm run check:live -- https://www.nadeesham.dev`           |
| `npm run typecheck`      | TypeScript, no output                                                                                                |
| `npm run lint`           | ESLint (Next.js core web vitals and TypeScript rules)                                                                |
| `npm run format`         | Prettier, including Tailwind class order                                                                             |
| `npm test`               | Playwright tests against `out/` (build first); `test:e2e` is the same                                                |
| `npm run check`          | Typecheck, lint, format check, build and tests, in that order                                                        |
| `npm run images`         | Rebuilds the profile images from `docs/` and every icon from the vector logo                                         |
| `npm run screenshots`    | Captures project screenshots from their live deployments                                                             |
| `npm run posters`        | Captures the hero posters (stills of the 3D opening, day and night) from a running preview (`npm run preview` first) |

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
    contact/           the contact form
    layout/            chapter rail, mobile header and menu, navigation, theme toggle, footer
    navigation/        view switch (immersive or standard), scroll progress, smooth scrolling
    pointer/           custom cursor and the light that follows the pointer
    immersive/         the 3D world: loader, canvas, scroll choreography
      scene/           camera rig, sky and lights, light path, logo, workspace, nodes,
                       exhibition, skills network, research lab, portal; textures, materials
    sections/          home-page chapters
    projects/          project rows, cards, archive, diagrams, code and metric figures
    case-study/        case-study header, body and next link
    ui/                shared primitives
  content/             all site copy (see above)
  hooks/               view mode, reduced motion, scroll progress
  lib/                 site constants, social-image rendering, theme script, smooth
                       scrolling, the shared pointer state, the contact form's rules
                       (shared with the server) and the Turnstile loader
    immersive/         story engine (scroll to camera beats), world layout, palettes, quality tiers
    seo/               SEO registry, metadata, structured data (schema.org)
  server/              the contact form's handler (validation, Turnstile, Resend)
  types/               content types
api/contact.ts         the one Vercel function: /api/contact
scripts/               preview server, security headers, nginx config, image and screenshot tools
  seo/                 SEO check, dashboard, schema.org vocabulary and validator
  docker/              container smoke test
tests/                 Playwright end-to-end and accessibility tests
  fixtures/seo-site/   a small example site for the SEO check's standard mode
public/                images (images/scene: the hero posters)
action.yml             the SEO check as a GitHub Action (Marketplace)
Dockerfile             the site as an nginx container image
.github/               workflows, Dependabot and Copilot review instructions
```

## Design

The home page is a journey through a small 3D world: one warm light path runs from
the logo past a scene for every chapter and ends at a lit portal. The page itself
stays ordinary HTML that scrolls normally over the world, and every word is real
text.

- **Type.** Plus Jakarta Sans for headings and reading text, with JetBrains Mono for
  chapter numbers, kickers, technology chips and code.
- **Colour.** Deep blue for the interface and warm amber for light. The accent is
  `#1E46C2` in the light theme (7.3:1 on the page background) and `#8AACFF` in the dark
  theme (8.4:1); amber text is `#a2560a` and `#ffb45b`. Every text and background pair
  meets WCAG AA.
- **Theme.** Every colour is a semantic variable (`bg`, `surface`, `sunken`, `fg`,
  `muted`, `rule`, `accent`, `amber`, `glow` and so on) defined once for light and once
  for dark in `src/app/globals.css`. No section has a fixed colour scheme, so the whole
  page follows the chosen theme; a test checks this on every page type. The 3D world has
  a day and a night palette and blends between them when the theme changes.
- The theme follows the operating system until the visitor picks one. The choice is
  stored in `localStorage` and applied before first paint.
- **Navigation.** On large screens a slim rail on the left holds the logo, the chapter
  numbers 01 to 08 with the reading progress, the CV, the theme toggle and the view
  switch; it widens to show the chapter names on hover or keyboard focus. Smaller
  screens have a compact header with a progress line and a full-screen menu.
- **Logo.** The N logo in a double ring, redrawn as vectors from `docs/icon.png` in
  `src/lib/brand.ts`. It has two versions, like optical sizes: the outlined original,
  which needs about 72 device pixels, and a solid N for small sizes. The tab icon,
  `favicon.ico` and sharing cards use the solid N; the home-screen and app icons the
  original. The 3D logo is extruded from the same outline. After changing `brand.ts`,
  run `npm run images`.
- **About.** A large portrait beside the story, with a warm amber rim light. With a
  mouse the frame tilts a few degrees towards the pointer and the rim light follows
  it; the photograph itself is shown as taken, with no filter. On large screens it
  stays in view while the story is read; on phones it comes first, under the title.
- **Pointer.** On a desktop with a mouse the system cursor becomes an amber dot exactly
  at the pointer, with a ring that trails it slightly. The ring grows over links,
  shows ↗ for links that leave the site and says "View project" over a case study or a
  3D project display. Buttons lean up to 6 px towards the pointer, cards catch a rim
  of light where it passes, and a soft glow follows it behind the content (never over
  text). Touch screens, pens, high-contrast mode and keyboard users keep the system
  cursor and none of this is drawn; with reduced motion the ring has no trail and
  buttons stay put. Focus outlines are unchanged.
- **Two views of the home page, same content.** The immersive view (the 3D world) is
  the default. The standard view is the same page without the world: chapters in plain
  panels, a still of the 3D logo in the hero. Visitors who ask for reduced motion or
  reduced data, browsers without working WebGL, and browsers that draw WebGL without
  a GPU (where the scene would crawl) get the standard view; anyone can switch from
  the rail, the menu or the footer, and the choice is remembered. Case
  studies and the 404 page have one view.

## The immersive view

**Layers.** A fixed full-screen canvas sits behind the page (`.world`, decorative,
hidden from assistive technology, never in the way of a pointer). The chapters scroll
over it in glass panels. Nothing is pinned by JavaScript; the opening uses CSS
`position: sticky` for its pinned stretch. On narrow screens a light veil over the
scene and a soft halo behind loose text keep the copy readable; on large screens the
veil covers only the text side.

**Smooth scrolling** (`src/components/navigation/SmoothScroll.tsx`, Lenis). With a
mouse or trackpad the wheel glides to a stop instead of stepping. Touch screens keep
their native scrolling and do not download Lenis; keyboard scrolling stays the
browser's; reduced motion turns it off. Links to a chapter on the same page glide
there and still behave like links: the address updates, history works and keyboard
focus moves to the chapter. A second click during a glide simply retargets it. One
clock drives everything: GSAP's ticker steps Lenis first, then ScrollTrigger and the
3D scene (React Three Fiber renders from that ticker), so the page, its animations
and the camera always agree on the scroll position in each frame. Every one of them steps by the
browser's frame timestamp rather than GSAP's own clock, which is read from `Date.now()`
and runs a millisecond or two fast or slow from frame to frame (motion stepped by it
judders), and the camera follows Lenis's exact scroll position rather than the
whole-pixel `scrollY`. Because Lenis
already smooths the scroll, the camera follows it more tightly and scrubbed
animations follow it directly, so nothing is smoothed twice.

**Story engine** (`src/lib/immersive/story.ts`). Elements on the page carry
`data-beat` (the hero's start and end, About, each role, each featured project, the
project gallery, Skills, Research, Education, Writing, Contact). The engine measures
where they are and maps the scroll position to a story value, holding on each beat
while its content is read. The mapping is monotonic and recalculated when the layout
changes.

**Camera** (`scene/CameraRig.tsx`). Each beat has a pose in
`src/lib/immersive/layout.ts`: where the camera stands, what it looks at, its field of
view, where the warm key light hangs and how far across the screen the subject sits
(so text on the left never covers it). The camera follows a smooth curve through the
poses, and a paused GSAP timeline, seeked every frame to the story value, eases between
them. The scene is a pure function of the scroll: reversing the scroll reverses it,
and the same scroll position always gives the same picture. Phones get their own
framing (the subject above the text, further back; the skills network lower, behind
the cards).

**Pointer in the scene** (`scene/PointerField.tsx`, desktop mouse only). A small warm
light hangs just in front of the camera along the pointer's line of sight; the logo
leans towards the pointer in the opening; shards near it drift aside and spin a
little faster; dust parts around it. A ray is cast at the project displays and skill
nodes every other frame, but only where nothing on the page covers the pointer: a
display with a case study lights up and turns slightly towards the pointer, and a
click opens the case study; a skill node lights up together with its card, and a
click brings the card into view. Each reaction is local, so the scene never moves
all at once.

**The page's own motion** (`ScrollChoreography.tsx`, GSAP ScrollTrigger, loaded on
demand). Chapter titles rise in word by word, panels rise into place and sink back
when scrolled past upwards, the hero's text drifts away as the closing line appears,
and an amber sweep opens the finale. Everything is visible without it; it adds only
starting states, at run time. Content reached with the keyboard is revealed at once.
With reduced motion none of it runs.

**Scenes.** All original and built in code: the extruded logo with neon rings and an
orbit, a desk with a live terminal, a node per role, an exhibition display per featured
project (showing that project's own screenshot or diagram), a gallery wall, a network
with a node per skill group (pointing at a group lights its node), interface panels
that rearrange themselves for the research chapter, and the portal. Every texture is
drawn on a canvas at run time or is a project screenshot from `public/images`. There are
no downloaded models, environment maps or third-party images.

**Performance.**

- The 3D engine (one chunk, about 265 KB gzipped) is not part of the first load. On
  desktops it starts when the browser is idle; on phones and tablets with the first
  scroll or touch, with a still of the scene (the hero poster, preloaded by the head
  script) standing in until then. The world is built in three steps, nearest first.
- Quality tiers (`src/lib/immersive/quality.ts`): phones get fewer particles and shards,
  no small details and a lower pixel ratio. At run time the pixel ratio steps down if
  frames are slow. Project screenshots load only when the camera comes near.
- If WebGL cannot start, or the context is lost, the page switches to the standard
  view without an error.
- So it does when the browser draws WebGL without a GPU, in software: Chrome's
  SwiftShader (a GPU turned off or blocked, many virtual machines and remote desktops,
  servers), Mesa's llvmpipe, Windows' Basic Render Driver. There the scene runs at a
  few frames a second and slows the whole page. `src/lib/immersive/webgl.ts` tells by
  the renderer's name, which never leaves the browser (Chrome still creates a context
  with `failIfMajorPerformanceCaveat` in that case, so that flag cannot tell). A
  visitor who picks the 3D view with the view switch still gets it, with the lightest
  scene at a pixel ratio of 1.

**Why not Drei.** Drei's text and environment helpers use web workers from `blob:`
URLs and a CDN, which the Content-Security-Policy (`'self'` only) blocks, and the few
helpers needed were short to write. Lenis is a plain module bundled with the site, so
the policy allows it.

**Debugging.** In the immersive view `window.__immersive` reports the story value, the
scroll target, the beats, the camera position, the theme blend, the pixel ratio and
what the pointer is over in the scene.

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
- **Immersive view tests** (`tests/immersive.spec.ts`): the 3D world renders without
  errors; every chapter is a stop on the camera's path; the camera follows the scroll
  forwards and back and lands in the same place; the scene holds steady while the page
  is still (no shaking between frames); links to a chapter land on it; the
  standard view can be chosen and is remembered; reduced motion and a browser without
  WebGL get the standard view; a browser drawing WebGL without a GPU gets the standard
  view and can still choose 3D; real renderer names are told apart correctly; keyboard
  focus never lands on hidden content; axe WCAG 2.2 AA in both themes with the world
  running.
- **Tests of the 3D world need a GPU.** GitHub's runners have none: Chromium draws
  WebGL in software there, so the site shows the standard view, as it would for a
  visitor, and those tests are skipped with the reason in the report (the renderer's
  name is noted on each). Everything else runs. They run on any machine with a GPU;
  `PW_NO_GPU=1 npm test` runs the suite the way GitHub does.
- **Pointer tests** (`tests/pointer.spec.ts`): the custom cursor appears with a mouse
  and sits exactly on the pointer; it reads links, links that leave the site and case
  studies; buttons lean at most 6 px and settle back; cards catch the light; with
  reduced motion the ring has no trail and buttons stay put; high-contrast mode and
  touch screens keep the system cursor.
- **Smooth scrolling tests** (`tests/smooth-scroll.spec.ts`): a wheel notch glides; the
  3D camera flies on evenly while the page glides (its speed changes by under 4% a
  frame); the
  chapter rail glides to a chapter, updates the address, moves focus and marks the
  chapter; a second click during a glide goes to the new chapter; back to top works;
  reduced motion turns it off; on a phone, menu links still close the menu and reach
  the chapter.
- **Release version tests** (`tests/release-version.spec.ts`): Release takes any
  typed version newer than the latest release, with or without a `v`; with none typed
  it bumps the latest by patch, minor or major as `npm version` does (the first release
  is `package.json`'s version); it refuses older or equal versions and says which would
  do, a version already on another commit, runs off `main`, tags not on `main`, and
  anything that is not a version; a re-run continues the same release; the step reads
  tags from a real git repository and writes its outputs.
- **Contact form tests** (`tests/contact-form.spec.ts`, `tests/contact-api.spec.ts`):
  the form sits beside the details on wide screens and above them on phones; every
  field is labelled; an empty send marks each required field and focuses the first;
  a valid message is posted once with a Turnstile token and the form clears; on a
  failure the message stays, with an email link; a 429 asks the visitor to wait; the
  server's field errors show on their fields; a copy with no server offers a prefilled
  email; it works with the keyboard alone; a link to `/#contact` in the 3D view shows
  the form at once. The function, run directly with Cloudflare and Resend stood in for:
  it emails the owner with Reply-To set to the visitor; whatever is typed is escaped in
  the HTML email; bad fields get a 422 with a message each; a failed or missing spam
  check, a honeypot, a send faster than 3 s, another site's origin, the wrong content
  type, an oversized body and an unconfigured function all send nothing; a Resend
  failure is reported as a failure; the acknowledgement goes only when turned on and
  only after the owner's email; the GET answer holds the public key and nothing secret.
- **Lighthouse** (local preview, Lighthouse 12, December 2026): mobile 95 performance,
  desktop 100, and 100 for accessibility, best practices and SEO on both. Mobile LCP
  2.9 to 3.0 s, desktop 0.6 s; CLS 0; total blocking time 0 to 10 ms. These cover the page
  load. The 3D world starts afterwards; with a 4x slower processor it took about
  1.2 s to its first frame, with no task longer than about 130 ms.
- The preview server sends the production Content-Security-Policy, so a CSP violation
  fails the tests as a console error.

## Deploying to Vercel

The site deploys from GitHub through Vercel's GitHub connection, on the owner's
personal Vercel account (not a team). Each pull request gets a preview link and each
merge to `main` goes live in production. No Vercel token is stored in GitHub.

**Connecting the repository, once** (after it is on GitHub)

1. In Vercel, choose Add New, Project, and import the GitHub repository. Vercel asks
   to install its GitHub app with access to the repository.
2. Set the project name to `nadeesha-medagama`. The root directory is `./`. Leave the framework
   preset, build and install commands and output directory alone: `vercel.json` sets
   them (framework Other, output `out/`), and its settings win over the dashboard's.
3. Deploy. The production branch is `main`.
4. Domains: add `www.nadeesham.dev` and `nadeesham.dev`, with the bare domain
   redirecting (308) to `www`. The site's canonical address is `https://www.nadeesham.dev`
   (`DEFAULT_SITE_URL` in `src/lib/site.ts`), so it must be the one that serves the
   pages, not the one that redirects.

How it fits together:

- `vercel.json` sets the build (`npm ci`, then `npm run build`, which runs the SEO
  check, so a schema problem fails the deployment) and the security and cache
  headers. They must match `scripts/security-headers.mjs`; a test checks.
- Vercel serves `out/` as it is and deploys `api/contact.ts` as a function beside it.
  The framework is set to Other because the Next.js preset would not serve a static
  export together with a function from `api/`.
- Vercel compiles the function with the nearest `tsconfig.json`, `api/tsconfig.json`,
  which makes CommonJS. Compiled with the site's own settings (ES modules), it could not
  be loaded and every request failed with `FUNCTION_INVOCATION_FAILED`. A test in
  `tests/contact-api.spec.ts` builds it the same way and calls it.
- Bare page paths (`/projects/devchoreo`) redirect permanently to the trailing-slash
  URL through a `redirects` rule in `vercel.json` that leaves `/api/` and `/_next/`
  alone. (Vercel's `trailingSlash` setting would also redirect `/api/contact`.) A test
  checks the rule against real paths.
- `docs/` (the private CV, original photo and logo source) is in `.gitignore`, so it
  never reaches GitHub or Vercel. `.vercelignore` also keeps it out of uploads made
  with the Vercel CLI.
- Preview deployments are protected by Vercel Authentication and sent with
  `X-Robots-Tag: noindex`, so only production is indexed. Canonical URLs always point
  to production.
- After each push to `main`, the Deploy production check workflow waits for Vercel's
  commit status to say the deployment has completed, then tests the live site. Run
  the same check yourself with `npm run check:live -- https://www.nadeesham.dev`.
- To undo a bad deployment, promote an earlier one in the Vercel dashboard (Instant
  Rollback). The live check runs again for it.

Environment variables (Project Settings, Environment Variables). The site builds
without any of them; the contact form needs the five marked "form" (see
[Contact form](#contact-form)). `.env.example` lists them all.

| Variable                       | Purpose                                                                   |
| ------------------------------ | ------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`         | Public origin, only to override the default `https://www.nadeesham.dev`   |
| `GOOGLE_SITE_VERIFICATION`     | Search Console ownership tag (HTML tag method, content only)              |
| `BING_SITE_VERIFICATION`       | Bing Webmaster Tools ownership tag                                        |
| `RESEND_API_KEY`               | Form. Resend key with sending access only. Secret                         |
| `CONTACT_TO_EMAIL`             | Form. Your inbox, where messages arrive                                   |
| `CONTACT_FROM_EMAIL`           | Form. Sender on your verified domain, e.g. `Portfolio <contact@your.dom>` |
| `TURNSTILE_SITE_KEY`           | Form. Turnstile site key (public; the function hands it to the form)      |
| `TURNSTILE_SECRET_KEY`         | Form. Turnstile secret key. Secret                                        |
| `CONTACT_SEND_ACKNOWLEDGEMENT` | `true` to also email the visitor a short "message received" note          |

**After going live**

1. Search Console: add a **Domain** property for `nadeesham.dev` and verify it with the
   TXT record Google gives you, added at the domain's DNS provider (name.com). It
   covers `www`, the bare domain and both protocols, and needs no redeploy. (Or add the
   URL-prefix property `https://www.nadeesham.dev/` and verify with the HTML tag: set
   `GOOGLE_SITE_VERIFICATION` and redeploy.) Then submit `https://www.nadeesham.dev/sitemap.xml`
   and, in URL Inspection, request indexing of the home page.
2. Bing Webmaster Tools: import the site from Search Console (no tag needed), or verify
   with the HTML meta tag through `BING_SITE_VERIFICATION`.
3. Run the Rich Results Test on the home page and one case study (links in the dashboard).
4. Check a share preview, for example with the LinkedIn Post Inspector.
5. Link to `https://www.nadeesham.dev` from the website field of your GitHub, LinkedIn and Medium
   profiles: links from profiles in the same name are what tie the name to the site.

`amplify.yml` and `customHttp.yml` are from the earlier AWS Amplify setup and are not
used by Vercel.

## Contact form

The Contact chapter has a form beside the direct details: name, email, phone and
website (both optional), a subject from a list, and the message. It posts to
`/api/contact`, a Vercel function (`api/contact.ts`, logic in `src/server/contact.ts`),
which:

1. accepts only JSON from the site's own pages, up to 20 KB;
2. quietly drops what only a bot does (a hidden field filled in, or a send within
   3 seconds of the form appearing), answering as if it had worked;
3. checks every field with the same rules as the browser (`src/lib/contact.ts`);
4. asks Cloudflare whether the Turnstile token is genuine, unused and for this form;
5. emails the message to you through Resend, from your own domain, with Reply-To set
   to the visitor, so replying goes straight to them;
6. if `CONTACT_SEND_ACKNOWLEDGEMENT` is `true`, sends the visitor a short note that the
   message arrived (it promises no reply time). If that note fails, the message still
   counts as sent.

The form shows success only when Resend has accepted the email. On any failure the
message stays in the form, with a link to email instead. Nothing is stored: there is
no database, and the function logs only what happened (sent, rejected, failed), never
names, addresses or messages. Turnstile loads only once a visitor starts filling in
the form, so readers who never use it load nothing from Cloudflare.

**Setting it up, once**

1. **Resend**: create an account, then Domains, Add domain, and add the DNS records it
   shows (SPF and DKIM; add the DMARC record it suggests too) at your DNS provider.
   Wait until the domain shows Verified. Then API Keys, Create API key, with
   permission "Sending access" (limited to that domain if you like).
2. **Cloudflare Turnstile**: in the Cloudflare dashboard, Turnstile, Add widget. Mode
   Managed (it shows a checkbox only when Cloudflare is unsure). Hostname:
   `nadeesham.dev` (a hostname also covers its subdomains, so `www` too). Do not add
   `vercel.app` itself: that would allow every site on Vercel. Copy the site key and the
   secret key.
3. **Vercel**, Project Settings, Environment Variables:
   - for **Production**: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`
     (an address on the verified domain), `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`,
     and `CONTACT_SEND_ACKNOWLEDGEMENT` if wanted;
   - for **Preview**: the same Resend and email values, but Cloudflare's test keys,
     which work on any address: site key `1x00000000000000000000BB` and secret key
     `1x0000000000000000000000000000000AA`. Preview links change with every branch,
     so they cannot be listed on the real widget; they are already private behind
     Vercel Authentication.

   Redeploy after changing variables: a deployment keeps the values it was built with.

4. **Rate limit** (Vercel Firewall, Configure, New rule, Rate limit; the Hobby plan
   includes one): if Request Path equals `/api/contact` and Method equals `POST`,
   allow 5 requests per 10 minutes per IP, then Rate Limit (the form tells the
   visitor to wait a few minutes). Publish the rule.

**Testing it before it goes live**

1. Open a pull request. On its preview deployment, send a message through the form.
2. Check that it arrives in `CONTACT_TO_EMAIL` (look in spam too), that the sender is
   your domain, and that Reply goes to the address typed in the form.
3. If the acknowledgement is on, check that the visitor's address received it.
4. In Vercel, the deployment's Logs show one `contact.sent` line per message, or the
   reason a message was refused.

Until a real message has arrived this way, treat the form as untested. The automated
tests stand in for Cloudflare and Resend, so they cannot prove delivery.

After a production deployment, `npm run check:live -- https://www.nadeesham.dev`
also checks that `/api/contact` answers with its key (it never sends a message).

**Where there is no function**: `next dev`, the local preview and the Docker image
serve only static files, so the form says it cannot send from there and offers the
message as a ready-written email (a `mailto:` link) instead.

## CI/CD (GitHub Actions)

Vercel deploys the website: a preview for each pull request and production for each
merge to `main`. Releases publish the Docker images and the Marketplace action.
Pushing a version tag only makes a draft, and nothing is published until you publish
it.

| Workflow (file)                                        | When it runs                                                           | What it does                                                                                                                                             |
| ------------------------------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI/CD pipeline (`ci.yml`)                              | Pushes to main, pull requests, by hand, Release                        | Types, lint, formatting, build with the strict SEO check, end-to-end tests, action self-test, Docker image test, dependency review                       |
| CodeQL security analysis (`codeql.yml`)                | Pushes to main, pull requests, weekly                                  | Code scanning of the TypeScript and the workflows                                                                                                        |
| Copilot code review (`copilot-review.yml`)             | A pull request opens or leaves draft                                   | Requests a Copilot review, guided by `.github/copilot-instructions.md`                                                                                   |
| Dependabot updates (`.github/dependabot.yml`)          | Weekly                                                                 | Pull requests for npm, GitHub Actions and Docker base image updates                                                                                      |
| Dependabot auto-merge (`dependabot-auto-merge.yml`)    | Dependabot pull requests                                               | Auto-merges patch and minor npm and Actions updates once the required checks pass                                                                        |
| Dependency updates (`dependency-updates.yml`)          | Weekly, by hand                                                        | Refreshes the lock file, applies `npm audit fix`, updates the schema.org vocabulary, opens one pull request                                              |
| Release (`release.yml`)                                | By hand from `main`, or a `v*.*.*` tag is pushed                       | Picks or checks the version (any newer one), runs CI, tags the commit (by hand), packages the site with checksums, creates a draft                       |
| Deploy production check (`deploy-production.yml`)      | Push to `main` (once Vercel reports it deployed), a promotion, by hand | Waits for Vercel's "Vercel" commit status, then checks the live site: every page, headers, cache rules, redirects, 404, the contact function, site files |
| Publish images to Docker Hub (`publish-dockerhub.yml`) | A release is published, by hand                                        | Pushes the nginx image for amd64 and arm64, with provenance and SBOM                                                                                     |
| Publish to GitHub Packages (`publish-ghcr.yml`)        | A release is published, by hand                                        | Pushes the same image to `ghcr.io`, with a provenance attestation                                                                                        |
| Publish Marketplace (`publish-marketplace.yml`)        | A release is published, by hand                                        | Checks `action.yml`, runs the action, moves the major tag (`v1`)                                                                                         |

Every third-party action is pinned to a commit SHA, every job has the least
permissions it needs, and pull requests from forks never run with secrets.

**Secrets and variables** (Settings, Secrets and variables, Actions)

| Name                   | Type     | Used by                | Value                                                                                                                |
| ---------------------- | -------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `DOCKERHUB_USERNAME`   | Secret   | Docker Hub             | Docker Hub user name                                                                                                 |
| `DOCKERHUB_TOKEN`      | Secret   | Docker Hub             | Docker Hub access token with read and write access                                                                   |
| `COPILOT_REVIEW_TOKEN` | Secret   | Copilot code review    | Fine-grained token with "Pull requests: read and write" on this repository, from an account with Copilot code review |
| `SITE_URL`             | Variable | CI, live check, images | Only to override the default `https://www.nadeesham.dev`; leave unset                                                |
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

Any version newer than the latest release can be released. The tag is the version:
`package.json`'s version is not checked or changed (the site does not use it). Start
Release in either of two ways:

- **By hand**: Actions, Release, Run workflow. Leave "Use workflow from" on `main`.
  Type any version (`1.0.1`, `v2.0.0`, `1.3.0-beta.1`), or leave it empty and pick
  **patch**, **minor** or **major** to bump the latest release (`v1.0.0` to `v1.0.1`,
  `v1.1.0` or `v2.0.0`; with no release yet, the first is `package.json`'s version).
  It runs the whole CI/CD pipeline on `main`'s latest commit, and only when
  everything passes tags that commit and makes the draft.
- **With a tag** on a commit on `main`: `git tag v1.1.0 && git push origin v1.1.0`.

Either way it refuses a version that is not newer than the latest release (so
Docker's `latest`, the action's `v1` and GitHub's Latest release always point at the
newest), a tag on a commit that is not on `main`, and anything that is not a version.
The run's summary says which version it releases and the release before it. To retry
a failed run, use "Re-run failed jobs": it keeps the same version. The rules are in
`scripts/release/version.mjs`, tested by `tests/release-version.spec.ts`.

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
The image has no server code, so its contact form offers email instead of sending.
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

The code is released under the [MIT License](LICENSE.md), including the SEO check and
its GitHub Action. The personal content is not: the text in `src/content/`, the photos
and images in `public/images/`, and the logo and the icons made from it are copyright
Nadeesha Medagama, all rights reserved. See [NOTICE.md](NOTICE.md).
