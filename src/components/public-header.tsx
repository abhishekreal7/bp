import { Mail, Medal, Newspaper, Trophy } from "lucide-react";
import { Logo } from "./ui";

function DirectoryIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="lucide"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
      <rect
        x="14.2"
        y="3.7"
        width="6.2"
        height="6.2"
        rx="1.6"
        transform="rotate(45 17.3 6.8)"
      />
    </svg>
  );
}

export function PublicHeader({
  page,
}: {
  page: "leaderboard" | "directory" | "product" | "digest" | "founders" | "hall-of-fame";
}) {
  return (
    <div role="banner" className="lbHeader">
      <div>
        <a href="/" aria-label="Bidapest home">
          <Logo />
        </a>
        <nav aria-label="Main">
          <a
            href="/"
            aria-current={page === "leaderboard" ? "page" : undefined}
          >
            <Trophy aria-hidden="true" /> Leaderboard
          </a>
          <a
            href="/hall-of-fame"
            aria-current={page === "hall-of-fame" ? "page" : undefined}
          >
            <Medal aria-hidden="true" /> Hall of Fame
          </a>
          <a
            href="/directory"
            aria-current={
              page === "directory"
                ? "page"
                : page === "product"
                  ? "location"
                  : undefined
            }
          >
            <DirectoryIcon /> Directory
          </a>
          <a
            href="/digest"
            aria-current={page === "digest" ? "page" : undefined}
          >
            <Mail aria-hidden="true" /> Weekly Digest
          </a>
          <a
            href="/founders"
            aria-current={page === "founders" ? "page" : undefined}
          >
            <Newspaper aria-hidden="true" /> Founder Newsletter
          </a>
        </nav>
      </div>
    </div>
  );
}
