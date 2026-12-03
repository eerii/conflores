import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(path));
    } else if (entry.name.endsWith(".html")) {
      files.push(path);
    }
  }
  return files;
}

function target(url) {
  const path = url.split(/[?#]/)[0];
  if (path === "/") return "build/index.html";
  if (path.endsWith("/")) return `build${path}index.html`;
  return `build${path}`;
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

const missing = [];
for (const file of await walk("build")) {
  const html = await readFile(file, "utf8");
  const urls = new Set();
  for (const match of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    urls.add(match[1]);
  }
  for (const match of html.matchAll(/srcset="([^"]*)"/g)) {
    for (const candidate of match[1].split(",")) {
      urls.add(candidate.trim().split(" ")[0]);
    }
  }
  for (const url of urls) {
    if (!url.startsWith("/") || url.startsWith("//")) continue;
    if (!await exists(target(url))) {
      missing.push(`${file}: ${url}`);
    }
  }
}

if (missing.length > 0) {
  console.error(missing.join("\n"));
  console.error(`missing: ${missing.length}`);
  Deno.exit(1);
}

console.log("links: ok");
