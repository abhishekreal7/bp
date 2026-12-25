export const MAX_TECH_STACK = 8;
export const MAX_TECH_LENGTH = 32;

export const TECH_SUGGESTIONS: readonly string[] = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "Node.js",
  "Supabase",
  "PostgreSQL",
  "Redis",
  "Vercel",
  "Netlify",
  "Cloudflare",
  "Stripe",
  "Dodo Payments",
  "OpenAI",
  "Anthropic",
  "Python",
  "Go",
  "Rust",
  "Drizzle",
  "Prisma",
  "Docker",
  "AWS",
  "Firebase",
  "Convex",
  "Astro",
  "Svelte",
  "Vue",
  "Remix",
  "Expo",
  "Swift",
];

const TECH_COLOR_MAP: Record<string, string> = {
  "next.js": "#0f172a",
  nextjs: "#0f172a",
  vercel: "#0f172a",
  react: "#0891b2",
  typescript: "#2563eb",
  javascript: "#eab308",
  "tailwind css": "#06b6d4",
  tailwind: "#06b6d4",
  "node.js": "#16a34a",
  nodejs: "#16a34a",
  supabase: "#10b981",
  postgresql: "#336791",
  postgres: "#336791",
  redis: "#dc2626",
  netlify: "#0d9488",
  cloudflare: "#f97316",
  stripe: "#635bff",
  "dodo payments": "#f59e0b",
  openai: "#0f766e",
  anthropic: "#c26d4a",
  claude: "#c26d4a",
  python: "#3776ab",
  go: "#00add8",
  rust: "#b45309",
  drizzle: "#65a30d",
  prisma: "#334155",
  docker: "#2563eb",
  aws: "#ea580c",
  firebase: "#f59e0b",
  convex: "#e11d48",
  astro: "#7c3aed",
  svelte: "#ea580c",
  vue: "#10b981",
  remix: "#1e293b",
  expo: "#0f172a",
  swift: "#f97316",
  graphql: "#db2777",
};

export function techColor(name: string): string {
  return TECH_COLOR_MAP[name.trim().toLowerCase()] ?? "#64748b";
}

export function parseTechStack(raw?: string | null): string[] {
  if (!raw) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const cleaned = part.replace(/[\r\n]/g, " ").trim().slice(0, MAX_TECH_LENGTH);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= MAX_TECH_STACK) break;
  }
  return out;
}

export function sampleTechStack(index: number): string[] {
  const presets: string[][] = [
    ["Next.js", "TypeScript", "OpenAI", "PostgreSQL", "Cloudflare"],
    ["Next.js", "TypeScript", "PostgreSQL", "Tailwind CSS", "Vercel"],
    ["Node.js", "Redis", "TypeScript", "AWS", "Docker"],
    ["React", "Supabase", "TypeScript", "Tailwind CSS", "Stripe"],
    ["Remix", "PostgreSQL", "Drizzle", "Cloudflare", "Tailwind CSS"],
    ["Python", "PostgreSQL", "React", "Redis", "AWS"],
    ["Next.js", "Convex", "TypeScript", "Anthropic", "Netlify"],
  ];
  return presets[index % presets.length];
}
