import { ArrowLeft } from "lucide-react";
import { Archive } from "@/components/archive";

export const metadata = {
  title: "Page not found | Bidapest",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <Archive>
      <article className="lbPublicationCard" style={{ marginTop: 32, maxWidth: 640 }}>
        <h1>Page not found</h1>
        <p className="lbFounderText">
          The page you’re looking for doesn’t exist or may have moved.
        </p>
        <div className="lbEditorialLinks">
          <a className="lbSecondary" href="/">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to leaderboard
          </a>
        </div>
      </article>
    </Archive>
  );
}
