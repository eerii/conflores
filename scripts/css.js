import { mkdir, readFile, writeFile } from "node:fs/promises";

const main = await readFile("assets/style/main.css", "utf8");
const imports = [...main.matchAll(/@import "([^"]+)";/g)];
let css = main;
for (const [, file] of imports) {
  const content = await readFile(`assets/style/${file}`, "utf8");
  css = css.replace(`@import "${file}";`, () => content);
}

await mkdir("build/style", { recursive: true });
await writeFile("build/style/main.css", css);
console.log(`css: ${imports.length}`);
