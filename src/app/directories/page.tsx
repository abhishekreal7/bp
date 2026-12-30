import "@fontsource-variable/inter/standard.css";
import { ArrowRight } from "lucide-react";
import { Archive } from "@/components/archive";
import { DirectoriesTable } from "@/components/directories-table";
import { absolute } from "@/lib/archive";
import { STARTUP_DIRECTORIES } from "@/lib/startup-directories";
import "./directories.css";

export const metadata = {
  title: "Startup Launch Directories List (Free & Paid) | Bidapest",
  description:
    "A curated list of startup, SaaS, and AI launch directories sorted by approximate Domain Rating (DR), with pricing and direct submission links.",
  alternates: { canonical: absolute("/directories") },
};

export default function DirectoriesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Startup Launch Directories",
    itemListElement: STARTUP_DIRECTORIES.filter((d) => !d.pinned).map(
      (dir, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: dir.name,
        url: dir.url,
      }),
    ),
  };

  return (
    <Archive>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="dirsShell">
        <div className="dirsIntro">
          <div>
            <span className="dirsEyebrow">Founder resource</span>
            <h1>Startup launch directories</h1>
            <p>
              20 places to submit your startup, SaaS, or AI product for early
              traffic and indexed backlinks — sorted by approximate DR.
            </p>
          </div>
          <a className="lbPrimary dirsTopCta" href="/">
            Claim a plaque — $1 <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>

        <DirectoriesTable items={STARTUP_DIRECTORIES} />

        <p className="dirsFootnote">
          DR values are approximate public snapshots and change over time. Check
          each site&apos;s current submission rules before paying.
        </p>
      </div>
    </Archive>
  );
}
