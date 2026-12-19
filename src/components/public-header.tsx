import { FolderOpen, Mail, Newspaper, Trophy } from "lucide-react";
import { Logo } from "./ui";

export function PublicHeader({
  page,
}: {
  page: "leaderboard" | "directory" | "product" | "digest" | "founders";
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
            href="/directory"
            aria-current={
              page === "directory"
                ? "page"
                : page === "product"
                  ? "location"
                  : undefined
            }
          >
            <FolderOpen aria-hidden="true" /> Directory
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
