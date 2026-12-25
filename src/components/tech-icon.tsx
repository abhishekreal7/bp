import { Code2 } from "lucide-react";
import {
  siAnthropic,
  siAstro,
  siCloudflare,
  siConvex,
  siDocker,
  siDodopayments,
  siDrizzle,
  siExpo,
  siFirebase,
  siGo,
  siGraphql,
  siJavascript,
  siNetlify,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siRedis,
  siRemix,
  siRust,
  siStripe,
  siSupabase,
  siSvelte,
  siSwift,
  siTailwindcss,
  siTypescript,
  siVercel,
  siVuedotjs,
  type SimpleIcon,
} from "simple-icons";
import { techColor } from "@/lib/tech-stack";

const icons = new Map<string, SimpleIcon>([
  ["anthropic", siAnthropic],
  ["astro", siAstro],
  ["claude", siAnthropic],
  ["cloudflare", siCloudflare],
  ["convex", siConvex],
  ["docker", siDocker],
  ["dodopayments", siDodopayments],
  ["drizzle", siDrizzle],
  ["expo", siExpo],
  ["firebase", siFirebase],
  ["go", siGo],
  ["graphql", siGraphql],
  ["javascript", siJavascript],
  ["netlify", siNetlify],
  ["nextjs", siNextdotjs],
  ["nodejs", siNodedotjs],
  ["postgres", siPostgresql],
  ["postgresql", siPostgresql],
  ["prisma", siPrisma],
  ["python", siPython],
  ["react", siReact],
  ["reactjs", siReact],
  ["redis", siRedis],
  ["remix", siRemix],
  ["rust", siRust],
  ["stripe", siStripe],
  ["supabase", siSupabase],
  ["svelte", siSvelte],
  ["swift", siSwift],
  ["tailwind", siTailwindcss],
  ["tailwindcss", siTailwindcss],
  ["typescript", siTypescript],
  ["vercel", siVercel],
  ["vue", siVuedotjs],
  ["vuejs", siVuedotjs],
]);

export function TechIcon({ name, size = 16 }: { name: string; size?: number }) {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const icon = icons.get(key);
  const style = { color: techColor(name), flexShrink: 0 };

  if (!icon) return <Code2 size={size} style={style} aria-hidden="true" />;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      style={style}
      aria-hidden="true"
    >
      <path d={icon.path} />
    </svg>
  );
}
