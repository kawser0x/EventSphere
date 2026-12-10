import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingAction } from "@/features/bookings/booking-action";
import { bookingStatuses, type Booking, type BookingStatus } from "@/features/bookings/booking";
import { PendingBookingsRefresh } from "@/features/bookings/pending-bookings-refresh";
import { formatEventDate, formatEventPrice, formatEventTime } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import type { ListingPagination } from "@/features/events/management";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { isAccountRole, requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Bookings | EventSphere" };

const endpoints = { user: "bookings/me", organizer: "organizer/bookings", admin: "admin/bookings" } as const;

export default async function BookingsPage({ params, searchParams }: PageProps<"/dashboard/[role]/bookings">) {
  const { role: requestedRole } = await params;
  if (!isAccountRole(requestedRole)) notFound();
  const { role } = await requireDashboardSession(requestedRole);

  const filters = await searchParams;
  const page = typeof filters.page === "string" && /^[1-9][0-9]{0,8}$/.test(filters.page) ? filters.page : "1";
  const statusFilter = typeof filters.status === "string" && Object.hasOwn(bookingStatuses, filters.status) ? filters.status as BookingStatus : "";
  const search = typeof filters.q === "string" ? filters.q.trim().slice(0, 120) : "";
  const paramsForPage = new URLSearchParams({ page });
  if (statusFilter) paramsForPage.set("status", statusFilter);
  if (search) paramsForPage.set("q", search);
  const result = await fetchAccountData<{ data: Booking[]; meta: ListingPagination }>(
    endpoints[role], paramsForPage,
  ).catch(() => null);
  const title = role === "user" ? "My bookings" : role === "organizer" ? "Listing bookings" : "All bookings";
  const apiBase = apiUrl("").href;
  const pagePath = `/dashboard/${role}/bookings`;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link href={`/dashboard/${role}`} className="text-sm font-medium underline underline-offset-4">Back to dashboard</Link>
        <header className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          {role === "user" && <Link href="/explore" className="text-sm font-semibold underline underline-offset-4">Explore events</Link>}
        </header>
        <form action={pagePath} className="mt-5 grid items-end gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
          <label className="text-sm font-medium">Search bookings
            <input name="q" type="search" defaultValue={search} maxLength={120} placeholder="Booking number or event title" className={`${organizerFieldClass} mt-1`} />
          </label>
          <div>
            <label htmlFor="booking-status-filter" className="text-sm font-medium">Status</label>
            <select id="booking-status-filter" name="status" defaultValue={statusFilter} className={`${organizerFieldClass} mt-1`}>
              <option value="">All statuses</option>
              {Object.entries(bookingStatuses).map(([value, status]) => <option key={value} value={value}>{status.label}</option>)}
            </select>
          </div>
          <button type="submit" className={`${organizerSaveClass} justify-center`}>Apply filters</button>
        </form>
        {!result && <p role="alert" className="mt-5 rounded-xl border border-line bg-surface p-4 text-sm text-danger">We couldn’t load bookings. Refresh to try again.</p>}
        {result?.data.length === 0 && <p className="mt-5 rounded-xl border border-line bg-surface p-4 text-sm text-moss">{search || statusFilter ? "No bookings match your filters." : "No bookings yet."}</p>}
        {role === "user" && result?.data.some((booking) => booking.status === "pending") && <PendingBookingsRefresh />}
        <div className="mt-5 space-y-4">
          {result?.data.map((booking) => {
            const status = bookingStatuses[booking.status];
            const ticketed = booking.event_type === "ticketed";
            const quantity = ticketed ? (booking.quantity === 1 ? "ticket" : "tickets") : (booking.quantity === 1 ? "guest" : "guests");
            return (
              <article key={booking.id} aria-labelledby={`booking-${booking.id}`} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-moss">Booking #{booking.id}</p>
                    <h2 id={`booking-${booking.id}`} className="mt-1 wrap-anywhere text-xl font-semibold">
                      {booking.is_public ? <Link href={`/events/${booking.event_slug}`} className="underline decoration-moss/50 underline-offset-4">
                        {booking.event_title}
                      </Link> : booking.event_title}
                    </h2>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${status.style}`}>{status.label}</span>
                </header>
                <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-moss">{ticketed ? "Event time" : "Service date"}</dt>
                    <dd className="mt-1 font-medium">
                      <time dateTime={booking.starts_at}>{formatEventDate(booking.starts_at)}{ticketed && ` · ${formatEventTime(booking.starts_at)}`}</time>
                    </dd>
                  </div>
                  <div><dt className="text-moss">Reservation</dt><dd className="mt-1 font-medium">{booking.quantity} {quantity}</dd></div>
                  <div><dt className="text-moss">Total</dt><dd className="mt-1 wrap-anywhere font-medium">{formatEventPrice(booking.total_price)}</dd></div>
                  {role !== "organizer" && <div><dt className="text-moss">Organizer</dt><dd className="mt-1 wrap-anywhere font-medium">{booking.organizer_name}</dd></div>}
                  {role !== "user" && <div><dt className="text-moss">Customer</dt><dd className="mt-1 wrap-anywhere font-medium">{booking.customer_name}</dd></div>}
                </dl>
                {booking.cancellation_reason && <p className="mt-4 whitespace-pre-wrap wrap-anywhere rounded-lg bg-danger-surface p-3 text-sm text-danger"><strong className="block">Cancellation reason</strong>{booking.cancellation_reason}</p>}
                {role === "user" && booking.status === "pending" && <p className="mt-4 text-sm text-moss">Awaiting organizer approval.</p>}
                {role === "user" && booking.can_cancel && <BookingAction apiBase={apiBase} id={booking.id} action="cancel" />}
                {role === "admin" && booking.can_cancel && <BookingAction apiBase={apiBase} id={booking.id} action="admin-cancel" />}
                {role === "user" && booking.status === "completed" && (
                  <Link href={`/dashboard/user/bookings/${booking.id}/review`}
                    className="mt-4 inline-flex rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:border-forest/50">
                    Review booking
                  </Link>
                )}
                {role === "organizer" && booking.can_complete && <BookingAction apiBase={apiBase} id={booking.id} action="complete" />}
                {role === "organizer" && booking.status === "pending" && (
                  <BookingAction apiBase={apiBase} id={booking.id} action="decision" canConfirm={booking.can_confirm} />
                )}
              </article>
            );
          })}
        </div>
        {result && <ListingPaginationNav pagination={result.meta} href={(number) => {
          const query = new URLSearchParams(paramsForPage);
          query.set("page", String(number));
          return `${pagePath}?${query}`;
        }} label="Booking pages" />}
      </div>
    </div>
  );
}
