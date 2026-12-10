import Link from "next/link";
import { categoryName, formatEventDate, formatEventPrice, formatEventTime } from "@/features/events/catalog";
import { CoverPreview } from "@/features/events/cover-preview";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { ListingStatus } from "@/features/events/listing-status";
import { managedStatuses, type ListingPagination, type ManagedEvent, type ManagedEventStatus } from "@/features/events/management";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { ReviewForm } from "@/features/organizers/review-form";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Manage events | EventSphere" };

type QueueStatus = ManagedEventStatus | "all";
const tabs: QueueStatus[] = ["all", "pending", "approved", "rejected", "completed", "cancelled"];

function queueHref(status: QueueStatus, search: string, page = 1) {
  const query = new URLSearchParams({ status, page: String(page) });
  if (search) query.set("q", search);
  return `/dashboard/admin/events?${query}`;
}

export default async function AdminEventReviews({ searchParams }: PageProps<"/dashboard/admin/events">) {
  await requireDashboardSession("admin");
  const filters = await searchParams;
  const status = tabs.find((tab) => tab === filters.status) ?? "pending";
  const page = typeof filters.page === "string" && /^[1-9][0-9]{0,8}$/.test(filters.page) ? filters.page : "1";
  const search = typeof filters.q === "string" ? filters.q.trim().slice(0, 120) : "";
  const result = await fetchAccountData<{ data: ManagedEvent[]; meta: ListingPagination }>(
    "admin/events", new URLSearchParams({ status, page, q: search }),
  ).catch(() => null);
  const apiBase = apiUrl("").href;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/admin" className="text-sm font-medium underline underline-offset-4">Back to admin dashboard</Link>
        <header className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Manage events</h1>
          <Link href="/dashboard/admin/events/new" className={organizerSaveClass}>Create listing</Link>
        </header>
        <form action="/dashboard/admin/events" className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-surface p-4">
          <input type="hidden" name="status" value={status} />
          <label className="min-w-0 flex-1 basis-48 text-sm font-medium">
            Event title or organizer
            <input name="q" type="search" defaultValue={search} maxLength={120} className={`${organizerFieldClass} mt-1`} />
          </label>
          <button type="submit" className={organizerSaveClass}>Search</button>
          {search && <Link href={queueHref(status, "")} className="px-2 py-2.5 text-sm font-medium underline underline-offset-4">Clear</Link>}
        </form>
        <nav aria-label="Filter events by status" className="mt-5 flex flex-wrap gap-2">
          {tabs.map((filter) => (
            <Link key={filter} href={queueHref(filter, search)} aria-current={status === filter ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${status === filter ? "border-forest bg-brand text-white" : "border-line bg-surface hover:border-forest/50"}`}>
              {filter === "all" ? "All events" : managedStatuses[filter].label}
            </Link>
          ))}
        </nav>
        {!result && <p role="alert" className="mt-5 rounded-xl border border-line bg-surface p-4 text-sm text-danger">We couldn’t load the listings. Refresh to try again.</p>}
        {result?.data.length === 0 && <p className="mt-5 rounded-xl border border-line bg-surface p-4 text-sm text-moss">{search ? "No listings match your search in this status." : "No listings in this status."}</p>}
        <div className="mt-5 space-y-4">
          {result?.data.map((event) => (
            <article key={event.id} aria-labelledby={`review-listing-${event.id}`}
              className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id={`review-listing-${event.id}`} className="wrap-anywhere text-xl font-semibold">{event.title}</h2>
                  <p className="mt-1 wrap-anywhere text-sm text-moss">Organized by {event.organizer_name}</p>
                </div>
                <ListingStatus status={event.status} />
              </div>
              <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <div><dt className="text-moss">Listing type</dt><dd>{event.type === "ticketed" ? "Ticketed event" : "Service package"} · {categoryName(event.category)}</dd></div>
                <div><dt className="text-moss">Date and time (Dhaka)</dt><dd>{formatEventDate(event.event_date)} · {formatEventTime(event.event_date)}</dd></div>
                <div><dt className="text-moss">Venue</dt><dd className="wrap-anywhere">{event.venue} · {event.location} · {event.district}</dd></div>
                <div><dt className="text-moss">Price and capacity</dt><dd>{formatEventPrice(event.price)} · {event.capacity} {event.type === "ticketed" ? "seats" : "guests"}</dd></div>
              </dl>
              <p className="mt-4 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed">{event.description}</p>
              {event.cover_revision && (
                <div className="mt-4"><CoverPreview key={event.cover_revision} apiBase={apiBase} path={`admin/events/${event.id}/cover`} title={event.title} /></div>
              )}
              {event.rejection_reason && (
                <p className="mt-4 rounded-lg bg-danger-surface p-3 text-sm whitespace-pre-wrap wrap-anywhere text-danger">
                  <strong className="block">Review feedback</strong>{event.rejection_reason}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
                <Link href={`/dashboard/admin/events/${event.id}`} className="underline underline-offset-4">Manage listing</Link>
                {event.status === "approved" && event.organizer_verified && (
                  <Link href={`/events/${event.slug}`} className="underline underline-offset-4">View published listing</Link>
                )}
              </div>
              {event.status === "pending" && event.organizer_verified && (
                <ReviewForm key={event.revision} apiBase={apiBase} path={`admin/events/${event.id}/status`} expected={{ revision: event.revision }} />
              )}
            </article>
          ))}
        </div>
        {result && <ListingPaginationNav pagination={result.meta} href={(pageNumber) => queueHref(status, search, pageNumber)} />}
      </div>
    </div>
  );
}
