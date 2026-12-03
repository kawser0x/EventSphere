import Link from "next/link";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { formatEventDate } from "@/features/events/catalog";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { AccountProfileForm } from "./account-profile-form";
import {
  applicationStatusStyles,
  type ApplicationResponse,
  type OrganizerOverview,
} from "./application";
import { BusinessProfileForm } from "./business-profile-form";
import { OrganizerApplicationSection } from "./dashboard";
import { OrganizerNavigation } from "./organizer-navigation";

const panelClass = "min-w-0 scroll-mt-24 rounded-2xl border border-line bg-white shadow-sm shadow-forest/5";
const metrics = [
  { key: "total", label: "Total listings", accent: "bg-[#e5ede3] text-forest", dot: "bg-forest" },
  { key: "published", label: "Published", accent: "bg-[#e8f1da] text-[#315b32]", dot: "bg-[#4b7a49]" },
  { key: "pending", label: "In review", accent: "bg-[#fcf1d9] text-[#79551c]", dot: "bg-[#a96d18]" },
] as const;
const listingStatuses = {
  approved: "Approved",
  pending: "In review",
  rejected: "Rejected",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;

const verification = {
  not_started: {
    title: "Verify your business",
    description: "Submit your business details and a supporting document so an admin can review your account.",
    action: "Start verification",
    target: "#verification",
  },
  pending: {
    title: "Review in progress",
    description: "An admin is reviewing the business details and documents you submitted.",
    action: "View submission",
    target: "#verification",
  },
  approved: {
    title: "Business verified",
    description: "You can now maintain your business phone, event specialty and description.",
    action: "Edit business profile",
    target: "#business-profile",
  },
  rejected: {
    title: "Changes requested",
    description: "Read the review feedback, update your application and submit it again.",
    action: "Review feedback",
    target: "#verification",
  },
  unavailable: {
    title: "Verification unavailable",
    description: "We couldn’t load your verification status. Refresh to try again.",
    action: null,
    target: null,
  },
} as const;

function ListingMetrics({ counts }: { counts: OrganizerOverview["counts"] | undefined }) {
  return (
    <dl aria-label="Listing totals" className="grid min-w-0 grid-cols-3 gap-2 sm:gap-4">
      {metrics.map(({ key, label, accent, dot }) => (
        <div key={key} className="min-w-0 rounded-xl border border-line bg-white px-3 py-4 shadow-sm shadow-forest/5 sm:rounded-2xl sm:p-5">
          <dt className="flex min-h-8 items-center gap-2 text-[0.72rem] font-medium leading-tight text-moss sm:min-h-6 sm:text-sm">
            <span className={`grid size-4 shrink-0 place-items-center rounded-full sm:size-6 ${accent}`} aria-hidden="true">
              <span className={`size-1.5 rounded-full ${dot}`} />
            </span>
            {label}
          </dt>
          <dd className="mt-2 text-[clamp(1.35rem,3vw,2.25rem)] leading-none font-semibold tracking-tight tabular-nums">
            {counts ? counts[key] : <span aria-label="Unavailable">—</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ListingTable({ overview, approved }: { overview: OrganizerOverview | null; approved: boolean }) {
  return (
    <section id="listings" tabIndex={-1} aria-labelledby="listings-heading" className={`${panelClass} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
        <h2 id="listings-heading" className="text-lg font-semibold tracking-tight">Recent listings</h2>
        {approved && <Link href="/dashboard/organizer/events" className="rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:border-forest/50">Manage listings</Link>}
      </div>
      {!overview ? (
        <p role="alert" className="px-5 py-8 text-sm text-red-700 sm:px-6">We couldn’t load your listings. Refresh to try again.</p>
      ) : overview.recent_events.length === 0 ? (
        <div className="flex min-h-44 flex-col items-center justify-center px-5 py-7 text-center">
          <span aria-hidden="true" className="grid size-12 place-items-center rounded-[0.95rem] bg-cream-shade text-forest">
            <span className="relative grid h-[1.15rem] w-[1.3rem] place-items-center rounded-[4px] border-[1.5px] border-current before:absolute before:inset-x-0 before:top-1 before:border-t-[1.5px] after:mt-1.5 after:size-1 after:rounded-full after:bg-current" />
          </span>
          <p className="mt-3 text-sm font-semibold text-deep-forest">No listings yet.</p>
        </div>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Your five most recent listings</caption>
          <thead className="bg-[#f6f8f3] text-xs text-moss">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium sm:px-6">Event</th>
              <th scope="col" className="hidden w-28 px-2 py-3 font-medium md:table-cell">Event date</th>
              <th scope="col" className="w-28 py-3 pr-5 pl-1 text-right font-medium sm:w-31 sm:pr-6">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {overview.recent_events.map((listing) => {
              const style = listing.is_public
                ? applicationStatusStyles.approved
                : applicationStatusStyles[listing.status as keyof typeof applicationStatusStyles] ?? "border-line bg-cream-shade text-moss";
              return (
                <tr key={listing.id} className="transition-colors hover:bg-cream/65">
                  <th scope="row" className="px-5 py-3.5 font-medium sm:px-6">
                    {listing.is_public ? (
                      <Link href={`/events/${listing.slug}`}
                        className="wrap-anywhere rounded-sm underline decoration-moss/45 underline-offset-4 hover:decoration-current focus-visible:outline-2">
                        {listing.title}
                      </Link>
                    ) : <span className="wrap-anywhere">{listing.title}</span>}
                    <time dateTime={listing.event_date} className="mt-1 block text-xs text-moss md:hidden">
                      {formatEventDate(listing.event_date)}
                    </time>
                  </th>
                  <td className="hidden px-2 py-3.5 text-xs text-moss md:table-cell">
                    <time dateTime={listing.event_date}>{formatEventDate(listing.event_date)}</time>
                  </td>
                  <td className="py-3.5 pr-5 pl-1 text-right sm:pr-6">
                    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.69rem] leading-tight font-medium ${style}`}>
                      {listing.is_public ? "Published" : listingStatuses[listing.status]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

function VerificationOverview({ application }: { application: ApplicationResponse | null }) {
  const status = application ? application.data?.verification_status ?? "not_started" : "unavailable";
  const content = verification[status];

  return (
    <section aria-labelledby="verification-status-heading"
      className="relative isolate flex min-h-57 min-w-0 flex-col overflow-hidden rounded-2xl bg-deep-forest p-5 text-cream shadow-sm sm:p-6 md:col-start-2 md:row-start-1">
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#375b3f_0%,transparent_74%)]" />
      <div className="flex items-center gap-2.5 text-xs font-medium text-[#e0edda]">
        <span className="grid size-7 place-items-center rounded-lg border border-white/20 bg-white/10 text-sm text-citrus" aria-hidden="true">
          {status === "approved" ? "✓" : <span className="size-2 rounded-full border border-current" />}
        </span>
        Organizer verification
      </div>
      <h2 id="verification-status-heading" className="mt-4 text-[1.3rem] leading-tight font-semibold tracking-tight">{content.title}</h2>
      <p className="mt-2 mb-5 max-w-72 text-sm leading-relaxed text-[#d5e4d7]">{content.description}</p>
      {content.target && (
        <a href={content.target}
          className="mt-auto inline-flex w-fit items-center gap-2 rounded-lg bg-citrus px-3.5 py-2.5 text-sm font-semibold text-deep-forest outline-offset-4 hover:bg-citrus-hover focus-visible:outline-2 focus-visible:outline-citrus">
          {content.action}
          <span aria-hidden="true">→</span>
        </a>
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
  const profile = application?.data;
  const approved = profile?.verification_status === "approved" ? profile : null;
  const workspaceName = profile?.business_name ?? account.name;
  const initials = workspaceName.trim().split(/\s+/u).slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase();

  return (
    <div className="min-h-[72dvh] bg-[#f2f5ee]">
      <div className="mx-auto grid max-w-[1440px] items-start gap-5 px-4 py-6 sm:px-8 sm:py-8 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-6 lg:px-10">
        <aside className="sticky top-24 hidden min-w-0 rounded-2xl border border-line bg-white p-3 shadow-sm shadow-forest/5 lg:block">
          <div className="mb-3 flex min-w-0 items-center gap-3 border-b border-line px-2 pt-2 pb-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-forest text-sm font-semibold text-citrus" aria-hidden="true">
              {initials || "ES"}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold" title={workspaceName}>{workspaceName}</p>
              <p className="mt-0.5 truncate text-xs text-moss">{profile?.district ?? "Organizer workspace"}</p>
            </div>
          </div>
          <OrganizerNavigation approved={Boolean(approved)} />
        </aside>

        <div className="min-w-0 space-y-5">
          <header id="overview" tabIndex={-1} className="flex scroll-mt-24 items-start justify-between gap-3 sm:items-center">
            <div className="min-w-0">
              <h1 className="text-[clamp(1.5rem,3.3vw,2.3rem)] leading-tight font-semibold tracking-[-0.038em] text-deep-forest">
                Organizer dashboard
              </h1>
              <p className="mt-1 wrap-anywhere text-sm text-moss lg:hidden">{workspaceName}</p>
            </div>
            <div className="shrink-0"><SignOutButton /></div>
          </header>
          <div className="rounded-xl border border-line bg-white p-1.5 lg:hidden">
            <OrganizerNavigation approved={Boolean(approved)} mobile />
          </div>
          <ListingMetrics counts={dashboard?.data.counts} />

          <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(14.5rem,0.55fr)] 2xl:grid-cols-[minmax(0,1fr)_19rem]">
            <VerificationOverview application={application} />
            <ListingTable overview={dashboard?.data ?? null} approved={Boolean(approved)} />
          </div>

          <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(14.5rem,0.55fr)] 2xl:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0 space-y-4">
              <OrganizerApplicationSection result={application} apiBase={apiBase} />
              {approved && (
                <section id="business-profile" tabIndex={-1} aria-labelledby="business-profile-heading" className={`${panelClass} p-5 sm:p-6`}>
                  <h2 id="business-profile-heading" className="text-lg font-semibold tracking-tight">Business profile</h2>
                  <BusinessProfileForm profile={approved} apiBase={apiBase} />
                </section>
              )}
            </div>
            <section id="account-profile" tabIndex={-1} aria-labelledby="account-profile-heading" className={`${panelClass} p-5 sm:p-6`}>
              <h2 id="account-profile-heading" className="text-lg font-semibold tracking-tight">Account profile</h2>
              <AccountProfileForm account={account} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
