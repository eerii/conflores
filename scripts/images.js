import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";

const OUTPUT_DIR = "build/_images";
const OUTPUT_URL = "/_images";
const MANIFEST = join(OUTPUT_DIR, "manifest.json");
const RASTER = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const PROFILES = [
  { dir: "assets/food", widths: [400, 800, 1200, 2000], quality: 82 },
  { dir: "assets/images", widths: [400, 800, 1200], quality: 80 },
];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(path));
    } else if (RASTER.has(extname(entry.name).toLowerCase())) {
      files.push(path);
    }
  }
  return files;
}

function slug(path) {
  const base = path.replace(/^assets\//, "").replace(/\.[^.]+$/, "");
  const clean = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(
    /^-|-$/g,
    "",
  );
  const hash = createHash("sha1").update(path).digest("hex").slice(0, 8);
  return `${clean}-${hash}`;
}

async function isFresh(path, entry, profile) {
  if (!entry || entry.profile !== profile) return false;
  const source = await stat(path);
  for (const variant of entry.variants) {
    try {
      const output = await stat(join(OUTPUT_DIR, basename(variant.url)));
      if (output.mtimeMs < source.mtimeMs) return false;
    } catch {
      return false;
    }
  }
  return true;
}

async function generate(path, widths, quality) {
  const metadata = await sharp(path).metadata();
  const rotated = (metadata.orientation ?? 1) >= 5;
  const width = rotated ? metadata.height : metadata.width;
  const height = rotated ? metadata.width : metadata.height;
  const targets = [...new Set(widths.map((target) => Math.min(target, width)))];
  const prefix = slug(path);
  const variants = [];

  for (const target of targets) {
    const filename = `${prefix}-${target}w.webp`;
    await sharp(path)
      .rotate()
      .resize({ width: target })
      .webp({ quality })
      .toFile(join(OUTPUT_DIR, filename));
    variants.push({
      width: target,
      height: Math.round(height * target / width),
      url: `${OUTPUT_URL}/${filename}`,
    });
  }

  return { profile: widths.join(","), width, height, variants };
}

let previous = {};
try {
  previous = JSON.parse(await readFile(MANIFEST, "utf8"));
} catch {
  previous = {};
}

await mkdir(OUTPUT_DIR, { recursive: true });

const manifest = {};
for (const profile of PROFILES) {
  for (const path of await walk(profile.dir)) {
    const url = `/${relative("assets", path)}`;
    manifest[url] = await isFresh(path, previous[url], profile.widths.join(","))
      ? previous[url]
      : await generate(path, profile.widths, profile.quality);
  }
}

await writeFile(MANIFEST, JSON.stringify(manifest));
console.log(`images: ${Object.keys(manifest).length}`);
