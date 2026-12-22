#!/usr/bin/env bash
# Checks a running container of the portfolio image:
#   scripts/docker/smoke-test.sh http://127.0.0.1:8080
# Pages, the trailing-slash redirect, the 404 page, content types, structured
# data, and the security and cache headers (with and without a proxy's https).
set -euo pipefail

base="${1:-http://127.0.0.1:8080}"
failures=0

fail() {
  echo "FAIL: $*"
  failures=$((failures + 1))
}
pass() {
  echo "ok:   $*"
}

# Waits for the server, up to 30 seconds.
for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "$base/"; then break; fi
  sleep 1
done

# status <path> <expected> [curl options...]
status() {
  local path="$1" expected="$2"
  shift 2
  local got
  got="$(curl -s -o /dev/null -w '%{http_code}' "$@" "$base$path")"
  if [ "$got" = "$expected" ]; then pass "$path returns $expected"; else fail "$path returned $got, expected $expected"; fi
}

# header <path> <name> <pattern> [curl options...]
header() {
  local path="$1" name="$2" pattern="$3"
  shift 3
  local value
  value="$(curl -s -o /dev/null -D - "$@" "$base$path" | tr -d '\r' | grep -i "^$name:" | head -n 1 | cut -d' ' -f2- || true)"
  if [[ "$value" =~ $pattern ]]; then pass "$path $name: $value"; else fail "$path $name is \"$value\", expected /$pattern/"; fi
}

# no_header <path> <name> [curl options...]
no_header() {
  local path="$1" name="$2"
  shift 2
  if curl -s -o /dev/null -D - "$@" "$base$path" | grep -qi "^$name:"; then
    fail "$path sends $name over plain http"
  else
    pass "$path has no $name over plain http"
  fi
}

status / 200
status /projects/devchoreo/ 200
status /projects/devchoreo 301
header /projects/devchoreo location '^/projects/devchoreo/$'
status /no-such-page/ 404
if curl -s "$base/no-such-page/" | grep -q '<h1'; then pass "404 serves the error page"; else fail "404 has no page body"; fi
status /sitemap.xml 200
status /robots.txt 200
status /llms.txt 200
status /manifest.webmanifest 200
status /favicon.ico 200

header / content-type '^text/html; charset=utf-8$'
header /sitemap.xml content-type '^(text|application)/xml'
header /robots.txt content-type '^text/plain'
header /manifest.webmanifest content-type '^application/manifest\+json'
header /favicon.ico content-type '^image/'

header / content-security-policy "frame-ancestors 'none'"
header / x-content-type-options '^nosniff$'
header / x-frame-options '^DENY$'
header / referrer-policy '^strict-origin-when-cross-origin$'
header / cross-origin-opener-policy '^same-origin$'
header / permissions-policy 'camera=\(\)'
header / cache-control 'max-age=0, must-revalidate'
header /no-such-page/ content-security-policy "default-src 'self'"
no_header / strict-transport-security
header / strict-transport-security '^max-age=63072000; includeSubDomains$' -H 'X-Forwarded-Proto: https'
header / content-security-policy 'upgrade-insecure-requests' -H 'X-Forwarded-Proto: https'
header / server '^nginx$'

asset="$(curl -s "$base/" | grep -o '/_next/static/[^"]*\.js' | head -n 1 || true)"
if [ -n "$asset" ]; then
  header "$asset" cache-control '^public, max-age=31536000, immutable$'
  header "$asset" content-security-policy "default-src 'self'"
else
  fail "no /_next/static/ script found on the home page"
fi

if curl -s "$base/" | grep -q 'application/ld+json'; then pass "home page has structured data"; else fail "home page has no structured data"; fi

echo
if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed."
  exit 1
fi
echo "All container checks passed."
