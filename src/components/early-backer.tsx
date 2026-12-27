import { Award } from "lucide-react";

export function EarlyBackerBadge({ launchListing = false }: { launchListing?: boolean }) {
  return (
    <span className="lbEarlyBacker" title={launchListing ? "One of the original Bidapest listings" : "One of the first 10 paid listings"}>
      <Award aria-hidden="true" />
      Early Backer
    </span>
  );
}
