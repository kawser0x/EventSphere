import Link from "next/link";
import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import type { ListingPagination } from "@/features/events/management";
import { Rating, RatingBreakdown } from "@/features/reviews/public-reviews";
import type { Review } from "@/features/reviews/review";
import { fetchAccountData } from "@/lib/api-profile";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "My reviews | EventSphere" };

type CustomerReview = Review & { booking_id: string; event_title: string; organizer_name: string };

export default async function CustomerReviews({ searchParams }: PageProps<"/dashboard/user/reviews">) {
  await requireDashboardSession("user");

  const { page: requestedPage } = await searchParams;
  const page = typeof requestedPage === "string" && /^[1-9][0-9]{0,8}$/.test(requestedPage) ? requestedPage : "1";
  const result = await fetchAccountData<{ data: CustomerReview[]; meta: ListingPagination }>(
    "reviews/me", new URLSearchParams({ page }),
  ).catch(() => null);

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/user" className="text-sm font-medium underline underline-offset-4">Back to dashboard</Link>
        <header className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">My reviews</h1>
          <Link href="/dashboard/user/bookings?status=completed" className="text-sm font-semibold underline underline-offset-4">Completed bookings</Link>
        </header>
        {!result && <p role="alert" className="mt-5 rounded-xl border border-line bg-surface p-4 text-sm text-danger">We couldn’t load your reviews. Refresh to try again.</p>}
        {result?.data.length === 0 && <p className="mt-5 rounded-xl border border-line bg-surface p-4 text-sm text-moss">You can write a review from a completed booking.</p>}
        <div className="mt-5 space-y-4">
          {result?.data.map((review) => (
            <article key={review.id} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="wrap-anywhere text-xl font-semibold">{review.event_title}</h2>
                  <p className="mt-1 wrap-anywhere text-sm text-moss">{review.organizer_name} · <time dateTime={review.created_at}>{formatEventDate(review.created_at)}</time></p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${review.status === "hidden" ? "border-warning-border bg-warning-surface text-warning" : "border-success-border bg-success-surface text-success"}`}>
                  {review.status === "hidden" ? "Hidden" : "Published"}
                </span>
              </header>
              {review.rating !== null && <div className="mt-3"><Rating value={review.rating} /></div>}
              <RatingBreakdown review={review} />
              {review.comment && <p className="mt-3 whitespace-pre-wrap wrap-anywhere text-sm">{review.comment}</p>}
              {review.moderation_reason && <p className="mt-3 whitespace-pre-wrap wrap-anywhere rounded-lg bg-warning-surface p-3 text-sm text-warning">{review.moderation_reason}</p>}
              <Link href={`/dashboard/user/bookings/${review.booking_id}/review`} className="mt-4 inline-flex rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:border-forest/50">Manage review</Link>
            </article>
          ))}
        </div>
        {result && <ListingPaginationNav pagination={result.meta} href={(number) => `/dashboard/user/reviews?page=${number}`} label="Review pages" />}
      </div>
    </div>
  );
}
