const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");

const artworkPaths = [
  "/bidapest-crown.webp",
  "/leaderboard/diamond.svg",
  "/leaderboard/platinum-corner.svg",
  "/leaderboard/ribbon-diamonds.svg",
  "/leaderboard/ribbon-fold.svg",
  "/leaderboard/silver-curl.svg",
  "/leaderboard/silver-scroll.svg",
  "/leaderboard/top-crown.svg",
];

// Keep the decorative artwork with the initial CSS on Cloudflare builds.
// The source images remain in public/ for editing and for local development.
module.exports = function inlineLeaderboardArtwork() {
  const assets = new Map();
  return {
    postcssPlugin: "bidapest-inline-leaderboard-artwork",
    Declaration(declaration) {
      declaration.value = declaration.value.replace(
        /url\(["'](\/[^"']+)["']\)/g,
        (url, path) => {
          if (!artworkPaths.includes(path)) return url;
          if (!assets.has(path)) {
            const file = resolve(__dirname, "../public", path.slice(1));
            const mime = path.endsWith(".svg") ? "image/svg+xml" : "image/webp";
            assets.set(path, `url("data:${mime};base64,${readFileSync(file).toString("base64")}")`);
          }
          return assets.get(path);
        },
      );
    },
  };
};
module.exports.postcss = true;
