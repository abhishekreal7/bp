import { Star } from "lucide-react";
import { ratingsFor, ratingsHidden, reviewsFor } from "@/lib/product-reviews";
import { ReviewForm } from "./review-form";

export async function ProductReviews({ slug }: { slug: string }) {
  if (await ratingsHidden(slug).catch(() => false)) return null;
  const [ratings, reviews] = await Promise.all([ratingsFor([slug]), reviewsFor(slug)]);
  const rating = ratings[slug];
  const mine = reviews.find(r => r.mine);
  return (
    <section id="reviews" className="productReviews">
      <header>
        <h2>Ratings &amp; reviews</h2>
        <span><Star aria-hidden="true" fill="#ffc342" />
          {rating?.count ? rating.average.toFixed(1) + " out of 5 · " + rating.count +
            (rating.count === 1 ? " rating" : " ratings") : "No ratings yet"}
        </span>
      </header>
      <ReviewForm slug={slug} initialStars={mine?.stars} initialBody={mine?.body} />
      {reviews.filter(r => r.body).map((r, index) => (
        <article key={index}>
          <header>
            <strong>{r.mine ? "You" : "Guest"}</strong>
            <span aria-label={r.stars + " out of 5 stars"} role="img">
              {[1,2,3,4,5].map(n => <Star key={n} aria-hidden="true" fill={n <= r.stars ? "#ffc342" : "none"} />)}
            </span>
            <time dateTime={r.updated_at.toISOString()}>
              {r.updated_at.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })}
            </time>
          </header>
          <p>{r.body}</p>
        </article>
      ))}
    </section>
  );
}
