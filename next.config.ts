import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  serverExternalPackages: ["postgres", "@sentry/node", "inngest"],
  experimental: { cpus: 4 },
  async headers() {
    return [
      {
        source: "/embed.js",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};
export default (phase: string) => ({
  ...config,
  distDir: phase === "phase-development-server" ? ".next" : ".prod",
});
