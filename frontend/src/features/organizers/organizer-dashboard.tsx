import Link from "next/link";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { formatEventDate } from "@/features/events/catalog";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { AccountProfileForm } from "./account-profile-form";
import { BusinessProfileForm } from "./business-profile-form";
import { OrganizerApplicationSection } from "./dashboard";
import type { ApplicationResponse, OrganizerOverview } from "./application";

const card = "scroll-mt-24 rounded-[1.35rem] border border-line bg-white p-5 sm:p-6";
const listingStatuses = {
  approved: "Approved",
  pending: "In review",
  rejected: "Rejected",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;
const countLabels = { total: "Total listings", published: "Published", pending: "In review" } as const;

function OrganizerListings({ overview }: { overview: OrganizerOverview | null }) {
  return (
    <section id="listings" aria-labelledby="listings-heading" className={card}>
      <h2 id="listings-heading" className="text-xl font-semibold">Your listings</h2>
      {!overview ? (
        <p role="alert" className="mt-3 text-sm text-red-700">We couldn’t load your listings. Refresh to try again.</p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {(Object.keys(countLabels) as (keyof typeof countLabels)[]).map((count) => (
              <div key={count} className="rounded-xl bg-cream-shade p-3 sm:p-4">
                <dt className="text-xs font-medium text-moss sm:text-sm">{countLabels[count]}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{overview.counts[count]}</dd>
              </div>
            ))}
          </dl>
          {overview.recent_events.length === 0 ? (
            <p className="mt-4 text-sm text-moss">No listings yet.</p>
          ) : (
            <ul aria-label="Recent listings" className="mt-4 divide-y divide-line">
              {overview.recent_events.map((listing) => (
                <li key={listing.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    {listing.is_public ? (
                      <Link href={`/events/${listing.slug}`} className="break-words text-sm font-semibold underline underline-offset-4">
                        {listing.title}
                      </Link>
                    ) : <p className="break-words text-sm font-semibold">{listing.title}</p>}
                    <time dateTime={listing.event_date} className="mt-1 block text-xs text-moss">{formatEventDate(listing.event_date)}</time>
                  </div>
                  <span className="rounded-full border border-line px-3 py-1 text-xs font-medium">
                    {listing.is_public ? "Published" : listingStatuses[listing.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

export async function OrganizerDashboard({ account }: { account: { name: string; email: string } }) {
  const [application, dashboard] = await Promise.all([
    fetchAccountData<ApplicationResponse>("organizer/application").catch(() => null),
    fetchAccountData<{ data: OrganizerOverview }>("organizer/dashboard").catch(() => null),
  ]);
  const apiBase = apiUrl("").href;
  const approved = application?.data?.verification_status === "approved" ? application.data : null;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Organizer dashboard</h1>
          <p className="mt-1 break-words text-sm text-moss">{account.name}</p>
        </div>
        <SignOutButton />
      </header>
      <nav aria-label="Organizer dashboard sections" className="mt-5 flex flex-wrap gap-2">
        <a href="#verification" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-forest/50">Verification</a>
        {approved && <a href="#business-profile" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-forest/50">Business profile</a>}
        <a href="#account-profile" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-forest/50">Account profile</a>
        <a href="#listings" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-forest/50">Listings</a>
      </nav>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-5">
          <OrganizerApplicationSection result={application} apiBase={apiBase} />
          {approved && (
            <section id="business-profile" aria-labelledby="business-profile-heading" className={card}>
              <h2 id="business-profile-heading" className="text-xl font-semibold">Business profile</h2>
              <BusinessProfileForm profile={approved} apiBase={apiBase} />
            </section>
          )}
        </div>
        <div className="space-y-5">
          <section id="account-profile" aria-labelledby="account-profile-heading" className={card}>
            <h2 id="account-profile-heading" className="text-xl font-semibold">Account profile</h2>
            <AccountProfileForm account={account} />
          </section>
          <OrganizerListings overview={dashboard?.data ?? null} />
        </div>
      </div>
    </div>
  );
}
