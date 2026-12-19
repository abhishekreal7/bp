"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function IndexingStatus({
  slug,
  submitted,
  pending,
  digest,
}: {
  slug: string;
  submitted: boolean;
  pending: boolean;
  digest: boolean;
}) {
  const router = useRouter();
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [pending, router]);
  return (
    <div className="stack">
      <p role="status" className="badge" style={{ width: "fit-content" }}>
        {submitted
          ? "Permanent dofollow page live & submitted for indexing"
          : pending
            ? "Permanent dofollow page live · submission queued"
            : "Permanent dofollow page live"}
      </p>
      <a href={"/p/" + slug}>View public product page →</a>
      {digest && <small>Included in the next Monday founder digest.</small>}
    </div>
  );
}
