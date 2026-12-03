import Link from "next/link";
import { redirect } from "next/navigation";
import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import type { ListingPagination } from "@/features/events/management";
import { ModerateReview } from "@/features/reviews/moderate-review";
import { Rating } from "@/features/reviews/public-reviews";
import type { Review } from "@/features/reviews/review";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Review moderation | EventSphere" };

const tabs = { published: "Published", hidden: "Hidden" } as const;
type ModerationStatus = keyof typeof tabs;
type ModerationReview = Review & { event_title: string; customer_name: string; organizer_name: string };

function url(status: ModerationStatus, page = 1) {
  return `/dashboard/admin/reviews?status=${status}&page=${page}`;
}

export default async function AdminReviewsPage({ searchParams }: PageProps<"/dashboard/admin/reviews">) {
  const { role } = await requireDashboardSession();
  if (role !== "admin") redirect(`/dashboard/${role}`);
  const params = await searchParams;
  const status = params.status === "hidden" ? "hidden" : "published";
  const page = typeof params.page === "string" && /^[1-9][0-9]{0,8}$/.test(params.page) ? params.page : "1";
  const reviews = await fetchAccountData<{ data: ModerationReview[]; meta: ListingPagination }>(
    "admin/reviews", new URLSearchParams({ status, page }),
  ).catch(() => null);

  return (
    <div className="min-h-[70dvh] bg-[#f2f5ee]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/admin" className="text-sm font-medium underline underline-offset-4">Back to admin dashboard</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Review moderation</h1>
        <nav aria-label="Review status" className="mt-5 flex flex-wrap gap-2">
          {(Object.keys(tabs) as ModerationStatus[]).map((tab) => (
            <Link key={tab} href={url(tab)} aria-current={status === tab ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${status === tab ? "border-forest bg-forest text-white" : "border-line bg-white hover:border-forest/50"}`}>
              {tabs[tab]}
            </Link>
          ))}
        </nav>
        {!reviews && <p role="alert" className="mt-5 rounded-xl border border-line bg-white p-4 text-sm text-red-700">We couldn’t load reviews. Refresh to try again.</p>}
        {reviews?.data.length === 0 && <p className="mt-5 rounded-xl border border-line bg-white p-4 text-sm text-moss">No {status} reviews.</p>}
        <div className="mt-5 space-y-4">
          {reviews?.data.map((review) => (
            <article key={review.id} aria-labelledby={`moderation-${review.id}`} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id={`moderation-${review.id}`} className="wrap-anywhere text-xl font-semibold">{review.event_title}</h2>
                  <p className="mt-1 wrap-anywhere text-sm text-moss">{review.organizer_name} · {review.customer_name} · {formatEventDate(review.created_at)}</p>
                </div>
                {review.rating !== null && <Rating value={review.rating} />}
              </header>
              {review.comment && <p className="mt-4 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed">{review.comment}</p>}
              {review.moderation_reason && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  <p className="font-semibold">Moderation reason</p>
                  <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{review.moderation_reason}</p>
                </div>
              )}
              <ModerateReview key={review.revision} apiBase={apiUrl("").href} id={review.id} revision={review.revision} hidden={review.status === "hidden"} />
            </article>
          ))}
        </div>
        {reviews && <ListingPaginationNav pagination={reviews.meta} label="Review pages" href={(number) => url(status, number)} />}
      </div>
    </div>
  );
}
