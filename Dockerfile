# syntax=docker/dockerfile:1
#
# The portfolio as a container: the static export served by nginx, as a
# non-root user on port 8080. The build runs the strict SEO check (postbuild),
# so an image is only produced from a site with valid structured data.
#
#   docker build -t portfolio .
#   docker run --rm -p 8080:8080 portfolio
#
# Build for another address with --build-arg NEXT_PUBLIC_SITE_URL=https://example.com
# (canonical URLs, the sitemap and structured data all use it).

# ---- Build: the static site, on the build machine's own architecture ----
# Base images are pinned by digest; Dependabot keeps them current.
FROM --platform=$BUILDPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /app
ENV CI=true \
    NEXT_TELEMETRY_DISABLED=1 \
    npm_config_audit=false \
    npm_config_fund=false \
    npm_config_update_notifier=false

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .
ARG NEXT_PUBLIC_SITE_URL=""
ARG GOOGLE_SITE_VERIFICATION=""
ARG BING_SITE_VERIFICATION=""
RUN npm run build \
 && node scripts/nginx-config.mjs > /app/nginx.conf

# ---- Runtime: nginx with the site and nothing else ----
FROM nginxinc/nginx-unprivileged:1.30-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03 AS runtime
COPY --from=build /app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/"]
