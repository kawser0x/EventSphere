import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelListing } from "@/features/events/cancel-listing";
import { formatEventDate, formatEventPrice } from "@/features/events/catalog";
import { CoverPreview } from "@/features/events/cover-preview";
import { ListingCoverForm } from "@/features/events/listing-cover-form";
import { ListingForm } from "@/features/events/listing-form";
import { ListingStatus } from "@/features/events/listing-status";
import { listingIsEditable, type OrganizerListingResponse } from "@/features/events/management";
import { requireOrganizerDashboard } from "@/features/events/management-api";
import { AccountApiError, fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";

export const metadata = { title: "Manage listing | EventSphere" };

export default async function EditOrganizerEventPage({ params }: PageProps<"/dashboard/organizer/events/[id]">) {
  await requireOrganizerDashboard();
  const { id } = await params;
  if (!/^[1-9][0-9]{0,19}$/.test(id)) notFound();
  const result = await fetchAccountData<OrganizerListingResponse>(`organizer/events/${id}`).catch((error) => {
    if (error instanceof AccountApiError && error.status === 404) notFound();
    return null;
  });
  const event = result?.data;
  const editable = Boolean(result?.meta.can_manage && event && listingIsEditable(event.status));
  const apiBase = apiUrl("").href;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-8">
        <Link href="/dashboard/organizer/events" className="text-sm font-medium underline underline-offset-4">Back to listings</Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="wrap-anywhere text-3xl font-semibold tracking-tight">{event?.title ?? "Manage listing"}</h1>
          {event && <ListingStatus status={event.status} />}
        </header>
        {event?.status === "approved" && <Link href={`/events/${event.slug}`} className="block text-sm font-medium underline underline-offset-4">View published listing</Link>}
        {event?.rejection_reason && (
          <div className="rounded-xl border border-danger-border bg-danger-surface p-4 text-sm text-danger">
            <p className="font-semibold">Review feedback</p>
            <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{event.rejection_reason}</p>
          </div>
        )}
        <section aria-label="Listing details" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          {!event || !result ? <p role="alert" className="text-sm text-danger">We couldn’t load the listing. Refresh to try again.</p> : editable ? (
            <>
              {event.status === "approved" && <p className="mb-4 text-sm text-moss">Saving changes sends this listing back to review.</p>}
              <ListingForm apiBase={apiBase} districts={result.meta.districts} event={event} />
            </>
          ) : (
            <>
              <p className="text-sm text-moss">{event.venue} · {event.district} · {formatEventDate(event.event_date)} · {formatEventPrice(event.price)}</p>
              <p className="mt-3 whitespace-pre-wrap wrap-anywhere text-sm">{event.description}</p>
            </>
          )}
        </section>
        {event && (editable || Boolean(event.cover_revision)) && (
          <section aria-labelledby="cover-heading" className="space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-7">
            <h2 id="cover-heading" className="text-lg font-semibold">Listing cover</h2>
            {event.cover_revision && <CoverPreview key={event.cover_revision} apiBase={apiBase} path={`organizer/events/${event.id}/cover`} title={event.title} />}
            {editable && <ListingCoverForm apiBase={apiBase} event={event} />}
          </section>
        )}
        {event && editable && <CancelListing apiBase={apiBase} id={event.id} revision={event.revision} />}
      </div>
    </div>
  );
}
