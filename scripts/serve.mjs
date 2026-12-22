/**
 * Serves the static export in out/ the way Vercel does, for local previews
 * and the end-to-end tests:
 *
 *   npm run build && npm run preview
 *
 * - /path/ serves /path/index.html
 * - /path (no trailing slash, no extension) redirects to /path/
 * - anything missing gets out/404.html with status 404
 * - text responses are compressed (brotli or gzip), as Vercel's CDN does,
 *   so local Lighthouse runs are representative
 */
import { createServer } from "node:http";
import { brotliCompressSync, constants as zlib, gzipSync } from "node:zlib";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { localHeaders } from "./security-headers.mjs";

const ROOT = join(process.cwd(), "out");

/**
 * The production headers from scripts/security-headers.mjs (the same values as
 * vercel.json), so the local preview and the end-to-end tests run under the
 * production Content-Security-Policy. HSTS and upgrade-insecure-requests are
 * left out because the preview is plain HTTP.
 */
const SECURITY_HEADERS = localHeaders();
const PORT = Number(process.env.PORT) || 4173;
// Only this machine can reach the preview (both loopback addresses, so
// "localhost" works whichever one it resolves to). Set HOST=0.0.0.0 to test
// from a phone on the same network.
const HOSTS = process.env.HOST ? [process.env.HOST] : ["127.0.0.1", "::1"];

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/** Compressed responses, so each version of a file is compressed only once. */
const compressed = new Map();

async function handle(request, response) {
  const url = new URL(request.url ?? "/", "http://localhost");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  // Refuse anything that would resolve outside out/ (or to a sibling such as out-old/).
  const safe = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  let file = join(ROOT, safe);
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  if (!extname(safe) && !safe.endsWith("/")) {
    // Built from the still-encoded path, with one leading slash: a decoded path
    // could start with "//" (a link to another site) or hold line breaks.
    const location = `/${url.pathname.replace(/^\/+/, "")}/${url.search}`;
    response.writeHead(308, { Location: location }).end();
    return;
  }
  if (safe.endsWith("/")) file = join(file, "index.html");

  let status = 200;
  if (!(await isFile(file))) {
    file = join(ROOT, "404.html");
    status = 404;
  }

  try {
    let body = await readFile(file);
    const type = TYPES[extname(file)] ?? "application/octet-stream";
    const headers = {
      ...SECURITY_HEADERS,
      "Content-Type": type,
      "Cache-Control": "no-store",
      Vary: "Accept-Encoding",
    };

    const accepts = String(request.headers["accept-encoding"] ?? "");
    const compressible = /^(text\/|application\/(json|xml|manifest)|image\/svg)/.test(type);
    if (compressible && body.length > 1024) {
      const encoding = accepts.includes("br") ? "br" : accepts.includes("gzip") ? "gzip" : null;
      if (encoding) {
        // Keyed by modification time, so a rebuild is never served from a stale entry.
        const { mtimeMs } = await stat(file);
        const key = `${encoding}:${file}:${mtimeMs}:${body.length}`;
        if (!compressed.has(key)) {
          compressed.set(
            key,
            encoding === "br"
              ? brotliCompressSync(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 5 } })
              : gzipSync(body),
          );
        }
        body = compressed.get(key);
        headers["Content-Encoding"] = encoding;
      }
    }

    response.writeHead(status, headers);
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(500).end("Could not read file");
  }
}

function listener(request, response) {
  // A bad request must never stop the server.
  handle(request, response).catch(() => {
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
}

for (const host of HOSTS) {
  const server = createServer(listener);
  server.on("error", (error) => {
    // A machine without IPv6 has no ::1; 127.0.0.1 is enough there.
    if (host === "::1" && !process.env.HOST && error.code === "EADDRNOTAVAIL") return;
    throw error;
  });
  server.listen(PORT, host, () => {
    if (host === HOSTS[0]) console.log(`Serving out/ at http://localhost:${PORT}`);
  });
}
