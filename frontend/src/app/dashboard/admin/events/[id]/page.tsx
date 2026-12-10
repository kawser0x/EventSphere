import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelListing } from "@/features/events/cancel-listing";
import { CoverPreview } from "@/features/events/cover-preview";
import { ListingCoverForm } from "@/features/events/listing-cover-form";
import { ListingForm } from "@/features/events/listing-form";
import { ListingStatus } from "@/features/events/listing-status";
import type { OrganizerListingResponse } from "@/features/events/management";
import { ReviewForm } from "@/features/organizers/review-form";
import { AccountApiError, fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Manage event | EventSphere" };

const panel = "rounded-2xl border border-line bg-surface p-5 sm:p-6";

export default async function AdminEventPage({ params }: PageProps<"/dashboard/admin/events/[id]">) {
  await requireDashboardSession("admin");
  const { id } = await params;
  if (!/^[1-9][0-9]{0,19}$/.test(id)) notFound();
  const result = await fetchAccountData<OrganizerListingResponse>(`admin/events/${id}`).catch((error) => {
    if (error instanceof AccountApiError && error.status === 404) notFound();
    return null;
  });
  const event = result?.data;
  const apiBase = apiUrl("").href;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-8">
        <Link href="/dashboard/admin/events?status=all" className="text-sm font-medium underline underline-offset-4">Back to events</Link>
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="wrap-anywhere text-3xl font-semibold tracking-tight">{event?.title ?? "Manage event"}</h1>
            {event && <p className="mt-1 wrap-anywhere text-sm text-moss">Organized by {event.organizer_name}</p>}
          </div>
          {event && <ListingStatus status={event.status} />}
        </header>

        {event && result ? (
          <>
            {event.status === "approved" && event.organizer_verified && (
              <Link href={`/events/${event.slug}`} className="inline-block text-sm font-medium underline underline-offset-4">View published listing</Link>
            )}
            {event.status === "pending" && event.organizer_verified && (
              <section aria-labelledby="admin-review-listing" className={panel}>
                <h2 id="admin-review-listing" className="font-semibold">Publication review</h2>
                <ReviewForm key={event.revision} apiBase={apiBase} path={`admin/events/${event.id}/status`} expected={{ revision: event.revision }} />
              </section>
            )}
            <section aria-label="Listing details" className={panel}>
              {event.rejection_reason && <p className="mb-4 whitespace-pre-wrap wrap-anywhere rounded-lg bg-danger-surface p-3 text-sm text-danger">{event.rejection_reason}</p>}
              <ListingForm scope="admin" apiBase={apiBase} event={event} districts={result.meta.districts} />
            </section>
            <section aria-labelledby="admin-event-cover" className={panel}>
              <h2 id="admin-event-cover" className="font-semibold">Listing cover</h2>
              {event.cover_revision && <CoverPreview key={event.cover_revision} apiBase={apiBase} path={`admin/events/${event.id}/cover`} title={event.title} />}
              <ListingCoverForm scope="admin" apiBase={apiBase} event={event} />
            </section>
            {event.status !== "cancelled" && <CancelListing scope="admin" apiBase={apiBase} id={event.id} revision={event.revision} />}
          </>
        ) : <p role="alert" className={`${panel} text-sm text-danger`}>We couldn’t load this event. Refresh to try again.</p>}
      </div>
    </div>
  );
}
