import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  serverExternalPackages: ["postgres", "@sentry/node", "inngest"],
  experimental: {
    cpus: 4,
  },
  webpack(config) {
    if (process.env.OPEN_NEXT_BUILD === "1") {
      config.resolve.alias.sharp = false;
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/embed.js",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
      {
        source: "/((?!slot/|embed\\.js).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
      {
        source: "/slot/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
export default (phase: string) => ({
  ...config,
  distDir:
    phase === "phase-development-server" || process.env.OPEN_NEXT_BUILD === "1"
      ? ".next"
      : ".prod",
});
