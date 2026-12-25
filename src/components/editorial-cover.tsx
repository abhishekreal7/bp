import { Crown, Mail, Newspaper, Sparkles } from "lucide-react";
import type { EditorialPost } from "@/lib/editorial";

export function EditorialCover({
  post,
  large = false,
}: {
  post: EditorialPost;
  large?: boolean;
}) {
  if (post.cover) {
    return (
      <div
        className={`editorialCover${large ? " editorialCoverLarge" : ""}`}
        data-tone={post.tone}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.cover} alt={post.title} className="editorialCoverImg" />
      </div>
    );
  }

  return (
    <div
      className={`editorialCover${large ? " editorialCoverLarge" : ""}`}
      data-tone={post.tone}
      aria-hidden="true"
    >
      <span className="editorialCoverTag">{post.tag}</span>

      {post.motif === "spotlight" && (
        <div className="editorialMockSpotlight">
          <div className="editorialLogoTile">
            {post.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.logo} alt="" />
            ) : (
              <Sparkles size={28} />
            )}
          </div>
          {post.domain && (
            <span className="editorialDomainPill">{post.domain}</span>
          )}
        </div>
      )}

      {post.motif === "launch" && (
        <div className="editorialMockCard">
          <div className="editorialMockHead">
            <span className="editorialMockIcon">
              <Newspaper size={14} />
            </span>
            <i className="w-50" />
          </div>
          <div className="editorialMockLines">
            <i className="w-90" />
            <i className="w-75" />
            <i className="w-45" />
          </div>
        </div>
      )}

      {post.motif === "rank" && (
        <div className="editorialMockPodium">
          <span className="podiumCol podium-2">
            <b>#2</b>
          </span>
          <span className="podiumCol podium-1">
            <Crown size={14} />
            <b>#1</b>
          </span>
          <span className="podiumCol podium-3">
            <b>#3</b>
          </span>
        </div>
      )}

      {post.motif === "digest" && (
        <div className="editorialMockDigest">
          <div className="editorialMockHead">
            <span className="editorialMockIcon digest">
              <Mail size={14} />
            </span>
            <span>Monday Digest</span>
          </div>
          <div className="editorialDigestRows">
            <div><span className="dot" /><i className="w-75" /></div>
            <div><span className="dot muted" /><i className="w-60" /></div>
            <div><span className="dot muted" /><i className="w-50" /></div>
          </div>
        </div>
      )}
    </div>
  );
}
