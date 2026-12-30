import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = fileURLToPath(new URL(".", import.meta.url));
const frontend = join(root, "../frontend");
const editorial = join(frontend, "redesign/editorial");
const dist = join(root, "dist");

// Only publish the Tide portfolio and its assets. Keep tests and the Azure site private.
await rm(dist, { recursive: true, force: true });
await mkdir(dist);
async function copy(from, to) {
  const target = join(dist, to);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(from, target);
}

for (const name of [
  "activity.js", "calendar.js", "activity.css", "workout-types.js", "creative.js", "coverage.js", "editorial.css", "easter-eggs.css", "easter-eggs.js",
  "tide-art.css", "tide-art.js", "tide.css", "bootstrap-icons-license.txt",
  "motion/visits.js", "motion/preview.js", "motion/preview.css", "motion/LICENSES.txt", "motion/tour.js",
]) await copy(join(editorial, name), name);
for (const name of await readdir(join(editorial, "vendor"))) {
  if (/\.(woff2|js|css|txt)$/.test(name)) await copy(join(editorial, "vendor", name), "vendor/" + name);
}

const icons = join(frontend, "images/favicon");
await copy(join(icons, "favicon.ico"), "favicon.ico");
for (const name of [
  "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png",
  "android-chrome-192x192.png", "android-chrome-512x512.png", "site.webmanifest",
]) await copy(join(icons, name), "images/favicon/" + name);

const html = await readFile(join(editorial, "index.html"), "utf8");
for (const [, path] of html.matchAll(/<img src="([^"]+)"/g)) {
  const asset = path.replace(/^(\.\.\/)+/, "");
  if (!/^[\w/-]+\.(jpg|png)$/.test(asset)) throw new Error("Unexpected image path: " + path);
  await copy(join(editorial, path), asset);
}
await writeFile(join(dist, "index.html"), html.replace(/src="(?:\.\.\/)+/g, 'src="'));
// Authorize the exact inline startup module. The artwork uses dynamic inline styles.
const startup = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
if (!startup) throw new Error("Missing portfolio startup module");
const hash = createHash("sha256").update(startup.replace(/\r\n?/g, "\n")).digest("base64");
await writeFile(join(dist, "_headers"), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${hash}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; manifest-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000
`);
await writeFile(join(dist, "_routes.json"), JSON.stringify({
  version: 1, include: ["/api/visits", "/api/activity", "/api/heatmap/*"], exclude: [],
}));
await writeFile(join(dist, "404.html"), '<!doctype html><title>Page not found</title><a href="/">Return to Dinesh Palli’s portfolio</a>');
