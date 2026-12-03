import { readFileSync } from "node:fs";

let manifest = {};
try {
  manifest = JSON.parse(readFileSync("build/_images/manifest.json", "utf8"));
} catch {
  manifest = {};
}

export function imageFor(src) {
  return manifest[src];
}

export function thumbFor(src) {
  return manifest[src]?.variants[0]?.url ?? src;
}

export function responsiveImages(markdown) {
  markdown.core.ruler.push("responsive-images", (state) => {
    for (const token of state.tokens) {
      if (token.type !== "inline") continue;
      for (const child of token.children ?? []) {
        if (child.type !== "image") continue;
        const image = imageFor(child.attrGet("src"));
        if (!image) continue;
        const largest = image.variants.at(-1);
        child.attrSet("src", image.variants[0].url);
        child.attrSet(
          "srcset",
          image.variants.map((variant) => `${variant.url} ${variant.width}w`)
            .join(", "),
        );
        child.attrSet("sizes", "(max-width: 768px) 100vw, 768px");
        child.attrSet("width", largest.width);
        child.attrSet("height", largest.height);
        child.attrSet("data-full", largest.url);
        child.attrSet("loading", "lazy");
        child.attrSet("decoding", "async");
      }
    }
  });
}
