# Security policy

## Reporting a vulnerability

Please report security problems privately, through GitHub: open this
repository's Security tab and choose "Report a vulnerability". Please do not open
a public issue or pull request for a security problem.

Include what you found, where (a URL, file or workflow), and how to reproduce it.
I will reply as soon as I can.

## What is covered

- The live site, <https://nadeesha-medagama.vercel.app>
- The latest release of the GitHub Action in `action.yml` (the `v1` tag)
- The Docker images published from this repository
- The workflows in `.github/workflows/`

## How the project is kept safe

- The site is static except for one function, `/api/contact`, behind the
  contact form. There is no database, no cookies and no stored visitor data.
- The contact function accepts only JSON from the site's own pages, checks
  every field, verifies a Cloudflare Turnstile token with Cloudflare before
  sending, escapes everything a visitor types in the email it sends, and never
  logs names, addresses or messages. Its keys live only in Vercel's environment
  variables, never in the browser or in Git. A Vercel Firewall rule limits how
  often one address can post to it.
- The only third-party code a page loads is Turnstile's script, from
  `challenges.cloudflare.com`, and only once a visitor starts filling in the
  form. The Content-Security-Policy allows that one origin and nothing else.
- Every response sends the same security headers (Content-Security-Policy,
  HSTS, `X-Frame-Options`, `X-Content-Type-Options` and others), from one
  source: `scripts/security-headers.mjs`. Tests check Vercel, nginx and the
  preview server against it, and check that every script in the build is one
  Next.js or this site wrote.
- Dependencies are audited in CI, updated by Dependabot after a 7-day cooldown,
  and installed from the lock file only. Every GitHub Action is pinned to a
  commit SHA, and CodeQL scans the code and the workflows.
- The SEO check treats the pages it reads as untrusted: it never opens files
  outside the site folder, and page text cannot create GitHub Actions commands.
