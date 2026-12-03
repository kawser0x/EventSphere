import Link from "next/link";
import type { Booking } from "@/features/bookings/booking";
import { formatEventDate, formatEventPrice, formatEventTime } from "@/features/events/catalog";
import { fetchAccountData } from "@/lib/api-profile";
import { WorkspaceHeader, WorkspaceLinks } from "./workspace";

type CustomerOverview = {
  counts: { upcoming_bookings: number; completed_bookings: number; saved_events: number; reviews: number };
  upcoming: Booking[];
};

export async function CustomerDashboard({ account }: { account: { name: string; email: string } }) {
  const result = await fetchAccountData<{ data: CustomerOverview }>("customer/dashboard").catch(() => null);
  const counts = result?.data.counts;

  return (
    <div className="min-h-[70dvh] bg-[#f2f5ee]">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <WorkspaceHeader title="Customer dashboard" {...account} />
        <WorkspaceLinks label="Customer dashboard sections" links={[
          { label: "My bookings", href: "/dashboard/user/bookings", count: counts?.upcoming_bookings, description: "Upcoming reservations" },
          { label: "Completed bookings", href: "/dashboard/user/bookings?status=completed", count: counts?.completed_bookings, description: "Past events and services" },
          { label: "Saved events", href: "/dashboard/user/saved", count: counts?.saved_events, description: "Listings on your shortlist" },
          { label: "My reviews", href: "/dashboard/user/reviews", count: counts?.reviews, description: "Feedback you’ve written" },
        ]} />
        <section aria-labelledby="upcoming-bookings" className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-sm shadow-forest/5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="upcoming-bookings" className="text-xl font-semibold tracking-tight">Coming up</h2>
            <div className="flex flex-wrap gap-3 text-sm font-semibold">
              <Link href="/explore" className="underline underline-offset-4">Explore events</Link>
              <Link href="/recommendations" className="underline underline-offset-4">Get recommendations</Link>
            </div>
          </div>
          {!result && <p role="alert" className="mt-4 text-sm text-red-700">We couldn’t load your booking summary. Refresh to try again.</p>}
          {result?.data.upcoming.length === 0 && <p className="mt-4 text-sm text-moss">You have no upcoming reservations.</p>}
          {result && result.data.upcoming.length > 0 && (
            <ul className="mt-3 divide-y divide-line">
              {result.data.upcoming.map((booking) => (
                <li key={booking.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 last:pb-0">
                  <div className="min-w-0">
                    {booking.is_public ? <Link href={`/events/${booking.event_slug}`} className="wrap-anywhere font-semibold hover:underline">{booking.event_title}</Link>
                      : <p className="wrap-anywhere font-semibold">{booking.event_title}</p>}
                    <p className="mt-1 wrap-anywhere text-sm text-moss">{booking.organizer_name} · Booking #{booking.id}</p>
                  </div>
                  <div className="text-sm sm:text-right">
                    <time dateTime={booking.starts_at} className="font-medium">{formatEventDate(booking.starts_at)}{booking.event_type === "ticketed" && ` · ${formatEventTime(booking.starts_at)}`}</time>
                    <p className="mt-1 text-moss">{formatEventPrice(booking.total_price)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
