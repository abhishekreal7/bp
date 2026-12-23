import { createHash } from "node:crypto";
import { z } from "zod";
import { db, local, requireThat } from "@/lib/db";
import { handle, protect } from "@/lib/http";
import { website, listingTags } from "@/lib/shared";
import {
  isValidXPostUrl,
  makeBadgeSlug,
  normalizeBadgeUrl,
  normalizeDomain,
  verifyBadgeOnSite,
} from "@/lib/badge-verify";

export const dynamic = "force-dynamic";

const freeBadgeInput = z.object({
  method: z.enum(["badge", "x_post"]).default("badge"),
  name: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[^\r\n]+$/),
  url: website,
  tagline: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[^\r\n]+$/),
  category: listingTags.default("Project"),
  email: z.email().trim().toLowerCase().max(254),
  logo: website.optional(),
  xPostUrl: z.string().trim().max(512).optional(),
  challenge: z.string().optional(),
});

export type PublicBadgeListing = {
  id: string;
  slug: string;
  name: string;
  url: string;
  domain: string;
  tagline: string;
  category: string;
  logo: string | null;
  verified_at: string;
};

export async function GET() {
  return handle(async () => {
    const rows = await db<PublicBadgeListing[]>`
      select id, slug, name, url, domain, tagline, category, logo, verified_at
      from badge_listings
      where active = true
      order by created_at desc
      limit 100`;
    return { listings: rows };
  });
}

function slugWithHash(baseSlug: string, domain: string): string {
  const hash = createHash("sha256").update(domain).digest("hex").slice(0, 6);
  return `${baseSlug.slice(0, 53)}-${hash}`;
}

export async function POST(req: Request) {
  return handle(async () => {
    const fetchSite = req.headers.get("sec-fetch-site");
    requireThat(!fetchSite || fetchSite === "same-origin", "Invalid origin", 403);
    const body = await req.json().catch(() => null);
    const parsed = freeBadgeInput.parse(body);
    await protect(req, !local, parsed.challenge ?? "", !local);

    const domain = normalizeDomain(parsed.url);
    const normalizedUrl = normalizeBadgeUrl(parsed.url);
    const baseSlug = makeBadgeSlug(domain);

    if (parsed.method === "x_post") {
      requireThat(
        parsed.xPostUrl && isValidXPostUrl(parsed.xPostUrl),
        "Enter a valid X post URL (https://x.com/yourhandle/status/...).",
        400,
      );
      const [existing] = await db<{ active: boolean }[]>`
        select active from badge_listings where domain = ${domain}`;
      requireThat(
        !existing?.active,
        "This domain already has an active listing.",
        409,
      );

      const upsertX = async (slug: string) => {
        const [saved] = await db<(PublicBadgeListing & { active: boolean })[]>`
          insert into badge_listings (slug, name, url, domain, tagline, category, logo, email, proof_type, proof_url, verified_at, active)
          values (${slug}, ${parsed.name}, ${normalizedUrl}, ${domain}, ${parsed.tagline}, ${parsed.category}, ${parsed.logo ?? null}, ${parsed.email}, 'x_post', ${parsed.xPostUrl!}, now(), false)
          on conflict (domain) do update set
            name = excluded.name,
            url = excluded.url,
            tagline = excluded.tagline,
            category = excluded.category,
            logo = coalesce(excluded.logo, badge_listings.logo),
            email = excluded.email,
            proof_type = 'x_post',
            proof_url = excluded.proof_url,
            verified_at = now()
          where badge_listings.active = false
          returning id, slug, name, url, domain, tagline, category, logo, verified_at, active`;
        return saved;
      };

      let saved;
      try {
        saved = await upsertX(baseSlug);
      } catch (err) {
        if ((err as { code?: string })?.code === "23505") {
          saved = await upsertX(slugWithHash(baseSlug, domain));
        } else {
          throw err;
        }
      }
      requireThat(saved, "This domain already has an active listing.", 409);
      const { active, ...listing } = saved;
      return { ok: true, pending: !active, listing };
    }

    const check = await verifyBadgeOnSite(normalizedUrl);
    requireThat(check.ok, check.reason || "Badge not found on your site.", 400);

    const upsertBadge = async (slug: string) => {
      const [saved] = await db<PublicBadgeListing[]>`
        insert into badge_listings (slug, name, url, domain, tagline, category, logo, email, proof_type, proof_url, verified_at, active)
        values (${slug}, ${parsed.name}, ${normalizedUrl}, ${domain}, ${parsed.tagline}, ${parsed.category}, ${parsed.logo ?? null}, ${parsed.email}, 'badge', null, now(), true)
        on conflict (domain) do update set
          name = excluded.name,
          url = excluded.url,
          tagline = excluded.tagline,
          category = excluded.category,
          logo = coalesce(excluded.logo, badge_listings.logo),
          email = excluded.email,
          proof_type = 'badge',
          proof_url = null,
          verified_at = now(),
          active = true
        returning id, slug, name, url, domain, tagline, category, logo, verified_at`;
      return saved;
    };

    let saved;
    try {
      saved = await upsertBadge(baseSlug);
    } catch (err) {
      if ((err as { code?: string })?.code === "23505") {
        saved = await upsertBadge(slugWithHash(baseSlug, domain));
      } else {
        throw err;
      }
    }

    return { ok: true, pending: false, listing: saved };
  });
}
