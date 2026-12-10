import Link from "next/link";
import { formatEventDate, formatEventPrice } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { ListingStatus } from "@/features/events/listing-status";
import { getOrganizerListings, requireOrganizerDashboard } from "@/features/events/management-api";
import { organizerSaveClass } from "@/features/organizers/form-styles";

export const metadata = { title: "Manage listings | EventSphere" };

export default async function OrganizerEventsPage({ searchParams }: PageProps<"/dashboard/organizer/events">) {
  await requireOrganizerDashboard();
  const { page } = await searchParams;
  const result = await getOrganizerListings(typeof page === "string" && /^[1-9][0-9]{0,8}$/.test(page) ? page : "1")
    .catch(() => null);

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/organizer#listings" className="text-sm font-medium underline underline-offset-4">Back to dashboard</Link>
        <header className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Manage listings</h1>
          {result?.meta.can_manage && <Link href="/dashboard/organizer/events/new" className={organizerSaveClass}>Create listing</Link>}
        </header>
        {result && !result.meta.can_manage && (
          <p className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
            An approved organizer profile is required to manage listings.{" "}
            <Link href="/dashboard/organizer/verification" className="font-semibold underline underline-offset-4">View verification</Link>
          </p>
        )}
        <section aria-label="Your listings" className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface">
          {!result ? (
            <p role="alert" className="p-5 text-sm text-danger">We couldn’t load your listings. Refresh to try again.</p>
          ) : result.data.length === 0 ? (
            <p className="p-5 text-sm text-moss">No listings yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {result.data.map((event) => (
                <li key={event.id} className="grid min-w-0 gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-6">
                  <div className="min-w-0">
                    <Link href={`/dashboard/organizer/events/${event.id}`} className="wrap-anywhere font-semibold underline underline-offset-4">
                      {event.title}
                    </Link>
                    <p className="mt-1 text-sm text-moss">{event.district} · {formatEventDate(event.event_date)} · {formatEventPrice(event.price)}</p>
                  </div>
                  <div><ListingStatus status={event.status} /></div>
                  <Link href={`/dashboard/organizer/events/${event.id}`} aria-label={`Manage ${event.title}`}
                    className="w-fit rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:border-forest/50">
                    Manage
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {result && <ListingPaginationNav pagination={result.meta} href={(pageNumber) => `/dashboard/organizer/events?page=${pageNumber}`} />}
        </section>
      </div>
    </div>
  );
}
