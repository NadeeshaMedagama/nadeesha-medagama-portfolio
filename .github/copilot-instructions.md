# Review instructions for this repository

This is a personal portfolio: a Next.js 16 App Router site built as a static export (`out/`) with TypeScript, Tailwind CSS v4 and Playwright tests. The repository is also a GitHub Action (`action.yml`) that checks other static sites for SEO and structured data problems.

When you review a pull request, look for the problems below first and say plainly when one is present. Skip style nits that Prettier or ESLint already enforce.

## Content on the site

- Every claim must be true and checkable. Flag invented certifications, testimonials, awards, metrics, employers, dates or numbers.
- Contact details are limited to email, LinkedIn, GitHub and Medium, plus Instagram and Facebook in the footer only. Flag any phone number, street address or other personal contact detail.
- Flag internal or confidential details about employers or clients: private repository links, internal code, unreleased product details or company secrets. Work projects are described at a high level only.
- Flag anything that could identify study participants or expose private research records.
- Site copy is plain and first person, with no marketing hype and no em dashes.
- Images must have meaningful `alt` text, or `alt=""` when they are decorative.

## Private files

- `docs/` holds private source files (a CV with referee contacts, original photos, the logo source). Nothing under `docs/` may be committed, copied into `public/`, uploaded or added to the Docker build context. `.gitignore`, `.vercelignore` and `.dockerignore` must keep excluding it.
- Flag committed secrets, tokens, `.env` files and `.vercel/`.

## SEO and structured data

- Page metadata and JSON-LD come from one registry: `src/content/seo.ts`, `src/lib/seo/pages.ts`, `src/lib/seo/schema.ts` and `src/lib/seo/metadata.ts`. Flag hand-written `<script type="application/ld+json">`, metadata or canonical URLs added elsewhere.
- Every page needs one title (10 to 65 characters), one description (50 to 160 characters), a canonical URL, Open Graph and Twitter tags and an image of 1200 x 630.
- `npm run build` runs the strict SEO check (`scripts/seo/check.mjs`). A change that weakens a rule in `scripts/seo/lib/` needs a reason and a test in `tests/seo.spec.ts` or `tests/seo-standard.spec.ts`.
- Strict mode (this site) must keep reporting every finding as an error. Standard mode (the Marketplace action's default) must not report a site's valid choices as errors.

## Next.js

- This Next.js version has breaking changes from older releases. Check `node_modules/next/dist/docs/` before accepting a suggested API, file convention or config option, and flag deprecated ones.
- The site is a static export (`output: "export"`, `trailingSlash: true`). Flag features that need a server at request time: route handlers that are not static, `cookies()`, `headers()`, server actions, image optimization or middleware. The one exception is the contact form's Vercel function, `api/contact.ts` (logic in `src/server/contact.ts`), which is not part of the Next.js build.
- Contact form: flag any secret (`RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`) reaching client code or a `NEXT_PUBLIC_` variable, visitor input used unescaped in email HTML or as the From address, logging of names, addresses or messages, and success shown before the server confirms the email was accepted. The form's optional phone field is the visitor's, not a contact detail of the owner.

## Security headers and hosting

- `scripts/security-headers.mjs` is the only source of the production headers. `vercel.json` must match it, the nginx config (`scripts/nginx-config.mjs`) is built from it, and `tests/hosting.spec.ts` checks both. Flag a header changed in one place only, or a Content-Security-Policy loosened without a reason.

## Code that handles outside input

- The SEO check (`scripts/seo/`) and `scripts/check-live.mjs` read pages written by other people. Flag any file access that is not checked to stay inside the site folder (after following symbolic links), and any output of page or server text that does not go through `clean()` or the annotation escaping.
- The preview server (`scripts/serve.mjs`) must only listen on loopback by default, must never build a redirect from a decoded path, and must not stop on a bad request.
- JSON-LD is printed through `serializeJsonLd`, which escapes `<`. Flag new `dangerouslySetInnerHTML`, inline event handlers, `javascript:` URLs, third-party scripts, or new sources in the Content-Security-Policy. `tests/scripts.spec.ts` guards these.

## GitHub Actions

- Pin every third-party action to a full commit SHA, with the version in a comment.
- Workflows that publish (release, images, Marketplace) must not use caches, so another run cannot change what is published.
- Give each workflow and job the least `permissions` it needs, and use `persist-credentials: false` on checkout unless the job pushes.
- Never put `${{ }}` expressions that carry user-controlled text (titles, branch names, inputs) directly in `run:`. Pass them through `env:`.
- Vercel deploys each merge to main to production through its GitHub connection, so CI must pass before anything merges. Image publishing and the Marketplace tag run only when a release is published, or when someone starts them by hand. No workflow holds Vercel credentials.
