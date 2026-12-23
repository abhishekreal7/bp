import path from "node:path";

const leaderboardArtwork = path.resolve(
  process.cwd(),
  "scripts/inline-leaderboard-artwork.cjs",
);

export default {
  plugins: {
    ...(process.env.OPEN_NEXT_BUILD === "1"
      ? { [leaderboardArtwork]: true }
      : {}),
    tailwindcss: {},
    autoprefixer: {},
  },
};
