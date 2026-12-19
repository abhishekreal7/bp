import { Archive } from "@/components/archive";
import { CopyText } from "@/components/ui";
import { absolute } from "@/lib/archive";
import { badgeSnippet } from "@/lib/badge";
import { directorySpotlights, featuredSites } from "@/lib/featured";

export const metadata = { title: "Website badges | Bidapest" };

export default function Badges() {
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Website badges</h1>
          <p>
            Copy the HTML into your site. Ranked listings have a badge on their{" "}
            <a className="underline" href="/directory">
              product page
            </a>
            .
          </p>
        </div>
      </div>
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
