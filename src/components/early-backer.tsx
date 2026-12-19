import { Award } from "lucide-react";

export function EarlyBackerBadge() {
  return (
    <span className="lbEarlyBacker" title="One of the first 10 paid listings">
      <Award aria-hidden="true" />
      Early Backer
    </span>
  );
}
