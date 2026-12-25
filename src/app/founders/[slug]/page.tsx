import { ArrowLeft, ArrowRight, Newspaper } from "lucide-react";
import { notFound } from "next/navigation";
import { Archive } from "@/components/archive";
import { EditorialCover } from "@/components/editorial-cover";
import { editorialPosts } from "@/lib/editorial";

export function generateStaticParams() {
  return editorialPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = editorialPosts.find((item) => item.slug === slug);
  return post
    ? {
        title: `${post.title} | Bidapest Founder Newsletter`,
        description: post.body,
      }
    : {};
}

export default async function FounderArticle({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = editorialPosts.find((item) => item.slug === slug);
  if (!post) notFound();
  const formatted = new Date(post.date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <Archive page="founders">
      <nav className="archiveCrumbs" aria-label="Breadcrumb">
        <a href="/founders">
          <ArrowLeft size={15} aria-hidden="true" /> Founder Newsletter
        </a>
        <span aria-current="page">{post.title}</span>
      </nav>
      <article className="lbPublicationCard lbEditorialArticle">
        <EditorialCover post={post} large />
        <div className="lbFounderByline" style={{ marginTop: 18 }}>
          <Newspaper size={16} aria-hidden="true" />
          <span>Bidapest editorial</span>
          <time dateTime={post.date}>{formatted}</time>
          <span>{post.readTime}</span>
        </div>
        <h1>{post.title}</h1>
        <p className="lbEditorialLead">{post.body}</p>
        {post.more && <p className="lbFounderText">{post.more}</p>}
        {post.link && (
          <a className="lbSecondary" href={post.link.href} rel={post.link.rel}>
            {post.link.label}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        )}
      </article>
    </Archive>
  );
}
