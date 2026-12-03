// @ts-nocheck no type definitions

import plugins from "./config/plugins.js";
import pre from "./config/pre.js";

export default function (config) {
  // Options
  config.ignores.add("README.md");
  config.ignores.add(".*");
  config.ignores.add(".pi/**");
  config.watchIgnores.add(".pi/**");
  config.setQuietMode(true);

  // Asset folder
  config.addPassthroughCopy({
    "assets/favicon.ico": "favicon.ico",
    "assets/fonts/": "fonts/",
    "assets/script/": "script/",
    "assets/style/": "style/",
    "assets/images/*.svg": "images/",
    "assets/images/*.webp": "images/",
    "assets/images/2025/*.svg": "images/2025/",
    "assets/images/2026/*.mp4": "images/2026/",
    "assets/images/2026/fosdem-talk-thumbnail.jpg": "images/2026/fosdem-talk-thumbnail.jpg",
  });

  // Collections
  config.addCollection("posts", (api) => api.getFilteredByGlob("blog/*.md"));
  config.addCollection("notes", (api) => api.getFilteredByGlob("blog/notes/*.md"));
  config.addCollection("both", (api) => api.getFilteredByGlob("blog{/,/notes/}*.md"));
  config.addCollection("webPlatformPosts", (api) =>
    api.getFilteredByGlob("blog/*.md").filter((post) =>
      post.data.tags?.includes("web-platform")
    )
  );
  config.addCollection("games", (api) =>
    api.getFilteredByGlob("games/*.md").sort((a, b) => b.date - a.date),
  );

  // Plugins
  plugins(config);

  // Preprocessors
  pre(config);
}

export const config = {
  // Default directories
  dir: {
    includes: "include",
    data: "data",
    output: "build",
  },
  // Use vento as a templating engine
  htmlTemplateEngine: "vto",
  markdownTemplateEngine: "vto",
};
