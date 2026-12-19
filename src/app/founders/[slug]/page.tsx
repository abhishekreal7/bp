import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { SpotlightShare } from "@/components/spotlight-share";
import { absolute } from "@/lib/archive";
import {
  spotlightDestination,
  spotlightPath,
  spotlights,
} from "@/lib/spotlights";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = spotlights.find((item) => item.slug === slug);
  if (!post) notFound();

  const url = absolute(spotlightPath(slug));
  const title = `${post.product.name}: ${post.title} | Bidapest`;
  const images = [
    {
      url: absolute(`/spotlights/${slug}.png`),
      width: 1200,
      height: 630,
      alt: `${post.product.name} spotlight from Bidapest`,
    },
  ];

  return {
    title,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: "Bidapest",
      url,
      title,
      description: post.description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: post.description,
      images,
    },
  };
}

export default async function SpotlightPage({ params }: Props) {
  const { slug } = await params;
  const post = spotlights.find((item) => item.slug === slug);
  if (!post) notFound();

  return (
    <Archive page="founders">
      <a className="archiveCrumbs spotlightBack" href="/founders">
        <ArrowLeft aria-hidden="true" /> Founder Newsletter
      </a>
      <article className="lbPublicationCard spotlightArticle">
        <header>
          <div className="lbFounderByline">
            <span className="lbMark">
              <Avatar product={post.product} />
            </span>
            <strong>{post.product.name}</strong>
            <span>Bidapest editorial</span>
          </div>
          <h1>{post.title}</h1>
          <p>{post.description}</p>
          <div className="spotlightActions">
            <a
              className="lbPrimary"
              href={spotlightDestination(post)}
              rel="sponsored"
            >
              {post.cta} <ArrowUpRight aria-hidden="true" />
            </a>
            <SpotlightShare
              title={post.title}
              url={absolute(spotlightPath(slug))}
            />
          </div>
        </header>
        <div className="spotlightBody">
          {post.sections.map(({ heading, body, lang }) => (
            <section key={heading} lang={lang}>
              <h2>{heading}</h2>
              <p>{body}</p>
            </section>
          ))}
        </div>
      </article>
    </Archive>
  );
}
