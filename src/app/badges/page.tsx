import { Archive } from "@/components/archive";
import { FreeBadgeForm } from "@/components/free-badge-form";
import { CopyText } from "@/components/ui";
import { absolute } from "@/lib/archive";
import { badgeSnippet } from "@/lib/badge";
import { directorySpotlights, featuredSites } from "@/lib/featured";

export const dynamic = "force-dynamic";
export const metadata = { title: "Website badges | Bidapest" };

export default function Badges() {
  const freeSnippet = badgeSnippet(absolute("/"));
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Website badges</h1>
          <p>
            Put the Bidapest badge on your site to get listed for free, or grab
            your featured badge below. Browse listed products in the{" "}
            <a className="underline" href="/directory">
              directory
            </a>
            .
          </p>
        </div>
      </div>
      <FreeBadgeForm
        snippet={freeSnippet}
        turnstileKey={process.env.NEXT_PUBLIC_TURNSTILE_KEY || undefined}
      />
      {featuredSites.map((site) => (
        <section key={site.domain} className="featureCode">
          <h2>{site.name}</h2>
          <CopyText
            value={badgeSnippet(
              absolute("/#featured-" + site.domain.replaceAll(".", "-")),
            )}
          />
        </section>
      ))}
      {directorySpotlights.map((site) => (
        <section key={site.domain} className="featureCode">
          <h2>{site.name}</h2>
          <CopyText
            value={badgeSnippet(
              absolute(
                "/directory#featured-" + site.domain.replaceAll(".", "-"),
              ),
            )}
          />
        </section>
      ))}
    </Archive>
  );
}
