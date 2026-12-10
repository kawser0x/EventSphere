import Image from "next/image";
import Link from "next/link";
import type { PostSummary } from "@/features/blogs/data";
import { BookingAction } from "@/features/bookings/booking-action";
import { bookingStatuses, type Booking } from "@/features/bookings/booking";
import { formatEventDate, formatEventPrice, formatEventTime } from "@/features/events/catalog";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import {
  applicationStatusStyles,
  type ApplicationResponse,
  type OrganizerOverview,
} from "./application";
import { organizerSaveClass } from "./form-styles";
import { OverviewRetry } from "./overview-retry";

const workspace = "/dashboard/organizer";
const newListing = `${workspace}/events/new`;
const panel = "min-w-0 rounded-2xl border border-line bg-surface shadow-sm shadow-brand-shadow/5";
const panelHeading = "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3.5 sm:px-5";
const textLink = "rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest";
const secondaryAction = "inline-flex min-h-9 items-center justify-center rounded-lg border border-line px-3 py-1.5 text-sm font-semibold outline-offset-2 hover:bg-cream-shade focus-visible:outline-2 focus-visible:outline-forest";
const heading = "text-[clamp(1.65rem,4vw,2.25rem)] leading-tight font-semibold tracking-tight text-deep-forest";
const metricsGrid = "grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4";
const number = new Intl.NumberFormat("en-BD");
const listingStatuses = {
  approved: "Approved",
  pending: "In review",
  rejected: "Rejected",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;
const verificationStatuses = {
  approved: "Verified organizer",
  pending: "Verification in review",
  rejected: "Verification rejected",
} as const;

type BlogOverviewData = { data: Pick<PostSummary, "id" | "title">[]; meta: { total: number } };

function OverviewHeader({ accountName, application }: { accountName: string; application: ApplicationResponse | null }) {
  const profile = application?.data;
  const status = profile?.verification_status;
  const action = status === "approved"
    ? { label: "Create listing", href: newListing }
    : { label: status === "rejected" ? "Update verification" : "Complete verification", href: `${workspace}/verification` };
  const statusStyle = status ? applicationStatusStyles[status] : "border-line bg-surface text-moss";

  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className={heading}>Organizer overview</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          {application?.meta.logo_path && (
            <Image src={application.meta.logo_path} width={28} height={28} alt="" unoptimized
              className="size-7 shrink-0 rounded-md border border-line bg-surface object-contain" />
          )}
          <p className="wrap-anywhere text-sm font-medium text-moss">{profile?.business_name ?? accountName}</p>
          {application && (
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle}`}>
              {status ? verificationStatuses[status] : "Verification not started"}
            </span>
          )}
        </div>
        {!application && <div className="mt-2"><OverviewRetry message="We couldn’t load your verification status." /></div>}
      </div>
      {status === "pending" ? (
        <Link href={action.href} className={secondaryAction}>View verification</Link>
      ) : application && (
        <Link href={action.href} className={`${organizerSaveClass} min-h-11 items-center gap-2`}>
          {status === "approved" && <span aria-hidden="true" className="text-lg leading-none">+</span>}
          {action.label}
        </Link>
      )}
    </header>
  );
}

function OverviewMetrics({ overview, publishedPosts }: { overview: OrganizerOverview | null; publishedPosts?: number }) {
  const metrics = [
    { label: "Pending requests", count: overview?.bookings?.counts.pending },
    { label: "Upcoming confirmed bookings", count: overview?.bookings?.counts.upcoming },
    { label: "Published listings", count: overview?.counts.published },
    { label: "Published posts", count: publishedPosts },
  ];

  return (
    <dl aria-label="Organizer totals" className={metricsGrid}>
      {metrics.map(({ label, count }) => (
        <div key={label} className={`${panel} flex items-center justify-between gap-3 px-4 py-3 sm:flex-col sm:items-start sm:gap-2 sm:px-5 sm:py-4`}>
          <dt className="text-sm leading-snug font-medium text-moss">{label}</dt>
          <dd className="text-2xl leading-none font-semibold tracking-tight tabular-nums sm:mt-auto sm:text-3xl">
            {count === undefined ? <span className="text-sm font-medium text-moss">Unavailable</span> : number.format(count)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BookingRequest({ booking, apiBase }: { booking: Booking; apiBase: string }) {
  const ticketed = booking.event_type === "ticketed";
  const unit = ticketed ? "ticket" : "guest";

  return (
    <li className="px-4 py-3.5 sm:px-5">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-forest [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 grow basis-48">
            <span className="block wrap-anywhere text-sm font-semibold">{booking.event_title}</span>
            <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xs text-moss">
              <time dateTime={booking.starts_at}>{formatEventDate(booking.starts_at)}{ticketed && ` · ${formatEventTime(booking.starts_at)}`}</time>
              <span aria-hidden="true">·</span>
              <span>{number.format(booking.quantity)} {unit}{booking.quantity === 1 ? "" : "s"}</span>
            </span>
          </span>
          <span className="flex items-center gap-3">
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${bookingStatuses.pending.style}`}>Pending</span>
            <span className={`${secondaryAction} gap-2 group-open:bg-cream-shade`}>
              Review<span className="sr-only"> booking #{booking.id}</span>
              <span aria-hidden="true" className="size-1.5 -translate-y-0.5 rotate-45 border-r border-b border-current group-open:translate-y-0.5 group-open:rotate-[225deg]" />
            </span>
          </span>
        </summary>
        <div className="mt-3 rounded-xl border border-line bg-cream px-3 py-3 sm:px-4">
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div className="min-w-0"><dt className="text-xs text-moss">Customer</dt><dd className="wrap-anywhere font-medium">{booking.customer_name}</dd></div>
            <div><dt className="text-xs text-moss">Total</dt><dd className="font-medium">{formatEventPrice(booking.total_price)}</dd></div>
          </dl>
          {!booking.can_confirm && <p className="mt-2 text-sm text-moss">This request is no longer eligible for confirmation.</p>}
          <BookingAction apiBase={apiBase} id={booking.id} action="decision" canConfirm={booking.can_confirm} />
        </div>
      </details>
    </li>
  );
}

function BookingRequests({ bookings }: { bookings: OrganizerOverview["bookings"] | undefined }) {
  const apiBase = apiUrl("").href;

  return (
    <section aria-labelledby="booking-requests" className={panel}>
      <div className={panelHeading}>
        <h2 id="booking-requests" className="font-semibold tracking-tight">Booking requests</h2>
        <Link href={`${workspace}/bookings?status=pending`} className={`${textLink} py-2 text-sm`}>View all requests <span aria-hidden="true">→</span></Link>
      </div>
      {!bookings ? (
        <div className="px-4 py-3 sm:px-5"><OverviewRetry message="We couldn’t load your booking requests." /></div>
      ) : bookings.pending_requests.length === 0 ? (
        <div className="px-4 py-4 sm:px-5">
          <p className="text-sm font-medium">No pending booking requests</p>
          <p className="mt-1 text-sm text-moss">New requests will appear here for review.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {bookings.pending_requests.map((booking) => <BookingRequest key={booking.id} booking={booking} apiBase={apiBase} />)}
        </ul>
      )}
    </section>
  );
}

function RecentListings({ overview, approved }: { overview: OrganizerOverview | null; approved: boolean }) {
  return (
    <section id="listings" aria-labelledby="recent-listings" className={`${panel} scroll-mt-24`}>
      <div className={panelHeading}>
        <h2 id="recent-listings" className="font-semibold tracking-tight">Recent listings</h2>
        <Link href={`${workspace}/events`} className={`${textLink} py-2 text-sm`}>Manage listings</Link>
      </div>
      {!overview ? (
        <div className="px-4 py-3 sm:px-5"><OverviewRetry message="We couldn’t load your listings." /></div>
      ) : overview.recent_events.length === 0 ? (
        <div className="px-4 py-4 text-sm sm:px-5">
          <p className="font-medium">No listings yet</p>
          {approved ? (
            <Link href={newListing} className={`${textLink} mt-2 inline-block underline`}>Create your first listing</Link>
          ) : <p className="mt-1 text-moss">Create a listing once your verification is approved.</p>}
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {overview.recent_events.map((listing) => {
            const label = listing.is_public ? "Published" : listingStatuses[listing.status];
            const style = listing.is_public || listing.status === "approved"
              ? applicationStatusStyles.approved
              : listing.status === "pending" || listing.status === "rejected"
                ? applicationStatusStyles[listing.status]
                : "border-line bg-cream-shade text-moss";
            return (
              <li key={listing.id} className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  {listing.is_public ? (
                    <Link href={`/events/${listing.slug}`} className={`${textLink} wrap-anywhere text-sm`}>{listing.title}</Link>
                  ) : <p className="wrap-anywhere text-sm font-semibold">{listing.title}</p>}
                  <time dateTime={listing.event_date} className="mt-1 block text-xs text-moss">{formatEventDate(listing.event_date)}</time>
                </div>
                <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${style}`}>{label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function BlogOverview({ posts }: { posts: BlogOverviewData | null }) {
  const latest = posts?.data[0];

  return (
    <section aria-labelledby="blog-overview" className={panel}>
      <div className={panelHeading}>
        <h2 id="blog-overview" className="font-semibold tracking-tight">Blog posts</h2>
        <Link href="/blogs/new" className={`${textLink} py-2 text-sm`}>Write a post</Link>
      </div>
      <div className="space-y-3 px-4 py-4 sm:px-5">
        {!posts ? <OverviewRetry message="We couldn’t load your blog posts." /> : latest ? (
          <div>
            <p className="mb-1 text-xs text-moss">Latest post</p>
            <Link href={`/blogs/${latest.id}`} className={`${textLink} wrap-anywhere text-sm underline`}>{latest.title}</Link>
          </div>
        ) : <p className="text-sm text-moss">You haven’t published a post yet.</p>}
        <Link href={`${workspace}/blogs`} className={`${textLink} inline-block text-sm`}>View all posts <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}

export function OrganizerOverviewLoading() {
  return (
    <div className="space-y-5" aria-busy="true">
      <h1 className={heading}>Organizer overview</h1>
      <p role="status" className="sr-only">Loading organizer overview</p>
      <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
        <div className={metricsGrid}>
          {[0, 1, 2, 3].map((item) => <div key={item} className={`${panel} h-14 sm:h-25`} />)}
        </div>
        <div className={`${panel} h-28`} />
        <div className="grid gap-4 xl:grid-cols-2">
          <div className={`${panel} h-28`} />
          <div className={`${panel} h-28`} />
        </div>
      </div>
    </div>
  );
}

export async function OrganizerDashboard({ account }: { account: { name: string } }) {
  const [application, dashboard, posts] = await Promise.all([
    fetchAccountData<ApplicationResponse>("organizer/application").catch(() => null),
    fetchAccountData<{ data: OrganizerOverview }>("organizer/dashboard").catch(() => null),
    fetchAccountData<BlogOverviewData>("blogs/me").catch(() => null),
  ]);
  const overview = dashboard?.data ?? null;

  return (
    <div className="space-y-5">
      <OverviewHeader accountName={account.name} application={application} />
      <OverviewMetrics overview={overview} publishedPosts={posts?.meta.total} />
      <BookingRequests bookings={overview?.bookings} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <RecentListings overview={overview} approved={application?.data?.verification_status === "approved"} />
        <BlogOverview posts={posts} />
      </div>
    </div>
  );
}
