import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

// Pin the upstream TSX used in this experiment. Stop on registry changes for review.
const components = {
  "animated-beam": "6afa2ee1d01694a428eb8517d48deebe5c6b532dc0ee871800bb9d92aae43e79",
  "blur-fade": "99a8e83aa8817f48e26d921e959ff9abefb5c2f1f0b72b166ed95e88e015949f",
  "dock": "c12d578d4a273036fa435b67d8374d6fe9c7bcb962665cefc7b851aa86d12441",
  "3d-card": "ec2f994a294aa81bb10d8a4a8512e1d9d90acdccf2fb1c8eadf83874c5be34e8"
};
async function source(file, url) {
  if (existsSync(file)) return readFileSync(file, "utf8");
  const response = await fetch(url);
  if (!response.ok) throw new Error(url + " failed: " + response.status);
  return response.text();
}
for (const [name, hash] of Object.entries(components)) {
  const base = name === "3d-card" ? "https://ui.aceternity.com/registry/" : "https://magicui.design/r/";
  const item = JSON.parse(await source(name + ".json", base + name + ".json"));
  const code = item.files[0].content;
  if (createHash("sha256").update(code).digest("hex") !== hash) throw new Error("Check upstream " + name);
  // The registry demo spans an entire panel. Let its gradient cross our
  // short connectors at a legible pace, including the 40px mobile path.
  const adapted = name === "animated-beam" ? code
    .replace('["10%", "110%"]', '["0%", "135%"]')
    .replace('["0%", "100%"]', '["-35%", "100%"]')
    .replace("ease: [0.16, 1, 0.3, 1]", 'ease: "linear"') : code;
  writeFileSync(name + ".tsx", adapted);
}
await build({
  entryPoints: ["preview.jsx"], outfile: "dist/preview.js",
  jsx: "automatic", format: "esm", bundle: true, minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  alias: { "@/lib/utils": "./classes.js" },
  banner: { js: "/* Optional motion preview. Source: tools/motion-preview. See LICENSES.txt. */" }
});
const licenses = [
  "Magic UI | https://magicui.design",
  await source("magicui-license.txt", "https://raw.githubusercontent.com/magicuidesign/magicui/main/LICENSE.md"),
  "3D Card | https://ui.aceternity.com/components/3d-card-effect"
];
for (const name of ["clsx","class-variance-authority","motion","motion-dom","motion-utils","framer-motion","react","react-dom","scheduler"]) {
  const path = "node_modules/" + name + "/";
  const file = ["license","LICENSE.md","LICENSE"].find(f => existsSync(path + f));
  licenses.push(name, readFileSync(path + file, "utf8").trim());
}
writeFileSync("dist/LICENSES.txt", licenses.join("\n\n") + "\n");
