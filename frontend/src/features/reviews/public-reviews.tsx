import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { apiUrl } from "@/lib/api-url";
import { ratingDimensions, type PublicReviews, type ReviewDimensions } from "./review";

export async function getPublicReviews(eventId: string, page: string) {
  const url = apiUrl(`events/${eventId}/reviews`, new URLSearchParams({ page }));
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("Reviews could not be loaded.");

  return response.json() as Promise<PublicReviews>;
}

export function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
      <span className="text-warning" aria-hidden="true">★</span>
      <span>{value.toFixed(1)} / 5</span>
    </span>
  );
}

export function RatingBreakdown({ review }: { review: ReviewDimensions }) {
  const ratings = ratingDimensions.flatMap(({ key, label }) => {
    const value = review[key];
    return value == null ? [] : [{ key, label, value }];
  });
  if (ratings.length === 0) return null;

  return (
    <dl aria-label="Detailed ratings" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs">
      {ratings.map(({ key, label, value }) => (
        <div key={key}>
          <dt className="text-moss">{label}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{value} / 5</dd>
        </div>
      ))}
    </dl>
  );
}

export function PublicReviewSection({ reviews, pageHref, organizer = false }: {
  reviews: PublicReviews | null;
  pageHref: (page: number) => string;
  organizer?: boolean;
}) {
  const rating = reviews?.meta.organizer_rating;

  return (
    <section id="reviews" aria-labelledby="reviews-title" className={organizer ? "scroll-mt-24" : "mt-8 scroll-mt-24 border-t border-line pt-6"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="reviews-title" className="text-2xl font-semibold tracking-tight">Reviews</h2>
        {!organizer && rating && rating.average !== null && (
          <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm" aria-label="Organizer rating">
            <p className="text-xs font-medium text-moss">Organizer rating</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <Rating value={rating.average} />
              <span className="text-xs text-moss">({rating.count} {rating.count === 1 ? "review" : "reviews"})</span>
            </div>
          </div>
        )}
      </div>
      {!reviews ? <p className="mt-3 text-sm text-moss">Reviews are temporarily unavailable.</p>
        : reviews.data.length === 0 ? <p className="mt-3 text-sm text-moss">{organizer ? "No reviews for this organizer yet." : "No reviews for this listing yet."}</p>
          : (
            <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
              <ul className="divide-y divide-line">
                {reviews.data.map((review) => (
                  <li key={review.id} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="wrap-anywhere font-semibold">{review.reviewer_name}</p>
                        <p className="mt-0.5 text-xs text-moss">
                          Verified booking · <time dateTime={review.created_at}>{formatEventDate(review.created_at)}</time>
                        </p>
                      </div>
                      <Rating value={review.rating} />
                    </div>
                    {review.event_title && <p className="mt-2 wrap-anywhere text-xs font-semibold text-moss">{review.event_title}</p>}
                    <RatingBreakdown review={review} />
                    {review.comment && <p className="mt-3 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed text-moss">{review.comment}</p>}
                  </li>
                ))}
              </ul>
              <ListingPaginationNav pagination={reviews.meta} label="Review pages" href={pageHref} />
            </div>
          )}
    </section>
  );
}
