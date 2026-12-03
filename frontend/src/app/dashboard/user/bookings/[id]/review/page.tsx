import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReviewForm } from "@/features/reviews/review-form";
import type { BookingReview } from "@/features/reviews/review";
import { AccountApiError, fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Review booking | EventSphere" };

export default async function BookingReviewPage({ params }: PageProps<"/dashboard/user/bookings/[id]/review">) {
  const { role } = await requireDashboardSession();
  if (role !== "user") redirect(`/dashboard/${role}/bookings`);
  const { id } = await params;
  if (!/^[1-9][0-9]{0,19}$/.test(id)) notFound();
  const result = await fetchAccountData<{ data: BookingReview }>(`reviews/booking/${id}`).catch((error) => {
    if (error instanceof AccountApiError && error.status === 404) notFound();
    return null;
  });
  const booking = result?.data;
  const review = booking?.review;

  return (
    <div className="min-h-[70dvh] bg-[#f2f5ee]">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/user/bookings" className="text-sm font-medium underline underline-offset-4">Back to my bookings</Link>
        <h1 className="mt-4 wrap-anywhere text-3xl font-semibold tracking-tight">{review ? "Your review" : "Review booking"}</h1>
        {booking && <p className="mt-2 wrap-anywhere text-sm text-moss">{booking.event_title} · Booking #{booking.booking_id}</p>}
        <section aria-label="Review details" className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-7">
          {!booking ? <p role="alert" className="text-sm text-red-700">We couldn’t load this booking. Refresh to try again.</p>
            : booking.booking_status !== "completed" ? <p className="text-sm text-moss">You can review this booking once it is completed.</p>
              : review?.status === "removed" ? <p role="status" className="text-sm text-moss">You removed this review.</p>
                : (
                  <>
                    {review?.status === "hidden" && (
                      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                        <p className="font-semibold">Hidden by an admin</p>
                        {review.moderation_reason && <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{review.moderation_reason}</p>}
                      </div>
                    )}
                    <ReviewForm apiBase={apiUrl("").href} bookingId={id} review={review ?? null} />
                  </>
                )}
        </section>
      </div>
    </div>
  );
}
