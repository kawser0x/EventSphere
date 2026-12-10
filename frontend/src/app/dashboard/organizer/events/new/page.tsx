import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingForm } from "@/features/events/listing-form";
import { getOrganizerListings, requireOrganizerDashboard } from "@/features/events/management-api";
import { organizerSecondaryClass } from "@/features/organizers/form-styles";
import { apiUrl } from "@/lib/api-url";

export const metadata = { title: "Create listing | EventSphere" };

export default async function NewOrganizerEventPage() {
  await requireOrganizerDashboard();
  const result = await getOrganizerListings().catch(() => null);
  if (result && !result.meta.can_manage) redirect("/dashboard/organizer/verification");

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/organizer/events" className="text-sm font-medium underline underline-offset-4">Back to listings</Link>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Create listing</h1>
          {result && (
            <Link href="/dashboard/organizer/ai-ask" target="_blank" rel="noopener" className={organizerSecondaryClass}>
              Draft description with AI <span className="sr-only">(opens in a new tab)</span>
            </Link>
          )}
        </div>
        <p className="mt-2 text-sm text-moss">An admin reviews your listing before it appears in Explore.</p>
        <section aria-label="New listing details" className="mt-5 rounded-2xl border border-line bg-surface p-5 sm:p-7">
          {result ? <ListingForm apiBase={apiUrl("").href} districts={result.meta.districts} />
            : <p role="alert" className="text-sm text-danger">We couldn’t load the form. Refresh to try again.</p>}
        </section>
      </div>
    </div>
  );
}
