import Image from "next/image";
import Link from "next/link";
import { AccountImageUpload } from "@/features/auth/account-image-upload";
import { AccountProfileForm } from "@/features/auth/account-profile-form";
import { profilePhoto } from "@/features/auth/profile-photo";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { bookingStatuses, type Booking } from "@/features/bookings/booking";
import { PendingBookingsRefresh } from "@/features/bookings/pending-bookings-refresh";
import { formatEventDate, formatEventPrice, formatEventTime } from "@/features/events/catalog";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";

type Account = { name: string; email: string; image?: string | null };

type CustomerOverview = {
  counts: { upcoming_bookings: number; pending_bookings: number; completed_bookings: number; saved_events: number; reviews: number };
  upcoming: Booking[];
  recent: Booking[];
};

const bookingsHref = "/dashboard/user/bookings";
const savedHref = "/dashboard/user/saved";
const reviewsHref = "/dashboard/user/reviews";
const profileHref = "#account-profile";
const destinations = [
  { href: "/dashboard/user", label: "Overview" },
  { href: bookingsHref, label: "My bookings" },
  { href: savedHref, label: "Saved events" },
  { href: reviewsHref, label: "My reviews" },
  { href: "/dashboard/user/blogs", label: "Blog posts" },
  { href: profileHref, label: "Profile" },
];
const metrics = [
  { key: "upcoming_bookings", label: "Upcoming bookings", href: `${bookingsHref}?status=confirmed`, accent: "bg-emerald-600" },
  { key: "pending_bookings", label: "Pending requests", href: `${bookingsHref}?status=pending`, accent: "bg-amber-500" },
  { key: "saved_events", label: "Saved events", href: savedHref, accent: "bg-brand" },
  { key: "completed_bookings", label: "Completed bookings", href: `${bookingsHref}?status=completed`, accent: "bg-sage" },
] as const;

const panel = "min-w-0 rounded-2xl border border-line bg-surface shadow-sm shadow-brand-shadow/5";
const outline = "outline-offset-4 focus-visible:outline-2 focus-visible:outline-forest";
const number = new Intl.NumberFormat("en-BD");

function bookingHref(id: string) {
  return `${bookingsHref}?q=${encodeURIComponent(`#${id}`)}`;
}

function quantityLabel({ quantity, event_type }: Booking) {
  const label = event_type === "ticketed" ? "ticket" : "guest";
  return `${number.format(quantity)} ${label}${quantity === 1 ? "" : "s"}`;
}

function CustomerNavigation({ account, initials, reviews }: { account: Account; initials: string; reviews: number | undefined }) {
  const photo = profilePhoto(account.image);

  return (
    <aside className="workspace-sidebar min-w-0 rounded-2xl border border-line bg-surface shadow-sm shadow-brand-shadow/5 lg:flex lg:flex-col lg:rounded-none lg:border-0 lg:border-r lg:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line p-4 lg:items-start">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span aria-hidden="true" className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand text-sm font-semibold text-citrus">
            {initials}
            {photo && <Image src={photo} alt="" width={44} height={44} unoptimized referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />}
          </span>
          <div className="min-w-0">
            <p className="wrap-anywhere text-sm font-semibold">{account.name}</p>
            <p className="mt-0.5 wrap-anywhere text-xs text-moss">{account.email}</p>
          </div>
        </div>
        <div className="lg:hidden"><SignOutButton /></div>
      </div>
      <nav aria-label="Customer workspace" className="grid grid-cols-2 gap-1 p-2.5 sm:grid-cols-3 lg:flex lg:flex-1 lg:flex-col lg:p-3">
        {destinations.map(({ href, label }) => {
          const current = href === "/dashboard/user";
          return (
            <Link key={href} href={href} aria-current={current ? "page" : undefined}
              className={`flex min-h-10 min-w-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest ${href === profileHref ? "lg:mt-auto" : ""} ${current ? "bg-selected text-deep-forest" : "text-moss hover:bg-cream-shade hover:text-forest"}`}>
              {label}
              {href === reviewsHref && reviews !== undefined && <span className="text-xs tabular-nums text-moss" aria-label={`${reviews} reviews`}>{number.format(reviews)}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="hidden border-t border-line p-4 lg:block"><SignOutButton /></div>
    </aside>
  );
}

function BookingActivity({ bookings }: { bookings: Booking[] | undefined }) {
  return (
    <section aria-labelledby="booking-activity-title" className={panel}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-4 sm:px-5">
        <h2 id="booking-activity-title" className="text-lg font-semibold tracking-tight">Booking activity</h2>
        <Link href={bookingsHref} className={`rounded-sm text-sm font-semibold underline-offset-4 hover:underline ${outline}`}>
          View all bookings <span aria-hidden="true">→</span>
        </Link>
      </header>
      {!bookings ? (
        <p role="alert" className="p-5 text-sm text-danger">We couldn’t load your booking activity. Refresh to try again.</p>
      ) : bookings.length ? (
        <ul className="divide-y divide-line">
          {bookings.map((booking) => {
            const date = formatEventDate(booking.starts_at);
            const [day, month] = date.split(" ");
            const status = bookingStatuses[booking.status];
            return (
              <li key={booking.id} className="last:overflow-hidden last:rounded-b-2xl">
                <Link href={bookingHref(booking.id)}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-4 transition-colors hover:bg-cream-shade/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-forest sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-5">
                  <time dateTime={booking.starts_at} className="flex w-12 flex-col items-center rounded-xl bg-cream-shade py-2 leading-none text-forest sm:w-13">
                    <span aria-hidden="true" className="text-lg font-semibold tabular-nums">{day}</span>
                    <span aria-hidden="true" className="mt-1 text-xs font-semibold">{month}</span>
                    <span className="sr-only">{date}</span>
                  </time>
                  <div className="min-w-0">
                    <p className="wrap-anywhere font-semibold leading-snug">{booking.event_title}</p>
                    <p className="mt-1 wrap-anywhere text-xs leading-relaxed text-moss">{booking.organizer_name} · {quantityLabel(booking)}</p>
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center gap-x-2 gap-y-1 sm:col-start-auto sm:flex-col sm:items-end">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.style}`}>{status.label}</span>
                    <p className="text-sm font-semibold tabular-nums">{formatEventPrice(booking.total_price)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid min-h-45 content-center p-5 sm:p-7">
          <p className="font-semibold">No bookings yet</p>
          <p className="mt-1.5 text-sm leading-relaxed text-moss">Your requests and reservations will appear here.</p>
        </div>
      )}
    </section>
  );
}

export async function CustomerDashboard({ account }: { account: Account }) {
  const overview = (await fetchAccountData<{ data: CustomerOverview }>("customer/dashboard").catch(() => null))?.data;
  const counts = overview?.counts;
  const nextBooking = overview?.upcoming[0];
  const initials = account.name.trim().split(/\s+/u).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase() || "ES";

  return (
    <div className="min-h-[72dvh] bg-workspace [--workspace-header-height:calc(5rem+1px)]">
      {Boolean(counts?.pending_bookings) && <PendingBookingsRefresh />}
      <div className="grid items-start gap-5 px-4 py-6 sm:px-8 sm:py-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-0 lg:p-0">
        <CustomerNavigation account={account} initials={initials} reviews={counts?.reviews} />

        <div className="mx-auto w-full min-w-0 max-w-[1220px] space-y-5 lg:px-6 lg:py-5">
          <header className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <h1 className="text-[clamp(1.6rem,3.4vw,2.4rem)] font-semibold leading-tight tracking-[-0.045em] text-deep-forest">Customer dashboard</h1>
            <Link href="/explore" className={`inline-flex items-center gap-3 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover ${outline}`}>
              Explore events <span aria-hidden="true">→</span>
            </Link>
          </header>

          <ul aria-label="Booking and saved event totals" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {metrics.map(({ key, label, href, accent }) => (
              <li key={key}>
                <Link href={href} className={`${panel} ${outline} group flex h-full flex-col justify-between gap-2.5 p-3.5 transition-colors hover:border-sage sm:p-4`}>
                  <span className="flex items-start gap-2 text-xs font-medium leading-snug text-moss sm:text-sm">
                    <span aria-hidden="true" className={`mt-1 size-2 shrink-0 rounded-full ${accent}`} />{label}
                  </span>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums sm:text-3xl">
                      {counts?.[key] !== undefined ? number.format(counts[key]) : <span aria-label="Unavailable">—</span>}
                    </span>
                    <span aria-hidden="true" className="text-sm text-moss group-hover:text-forest">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(14rem,0.57fr)]">
            <BookingActivity bookings={overview?.recent} />

            <div className="min-w-0 space-y-4">
              <section aria-labelledby="next-booking-title" className={`${panel} p-5`}>
                <h2 id="next-booking-title" className="text-lg font-semibold tracking-tight">Next confirmed booking</h2>
                {nextBooking ? (
                  <>
                    <p className="mt-3 wrap-anywhere font-semibold leading-snug">{nextBooking.event_title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-moss">
                      <time dateTime={nextBooking.starts_at}>
                        {formatEventDate(nextBooking.starts_at)}{nextBooking.event_type === "ticketed" && ` · ${formatEventTime(nextBooking.starts_at)}`}
                      </time>
                      {` · ${quantityLabel(nextBooking)}`}
                    </p>
                    <Link href={bookingHref(nextBooking.id)} className={`mt-3 inline-block rounded-sm text-sm font-semibold underline underline-offset-4 ${outline}`}>
                      View booking <span aria-hidden="true">→</span>
                    </Link>
                  </>
                ) : <p className="mt-2 text-sm leading-relaxed text-moss">{overview ? "No upcoming confirmed bookings." : "Booking details are currently unavailable."}</p>}
              </section>

              <section aria-labelledby="customer-ai-title" className="overflow-hidden rounded-2xl bg-brand-deep text-on-brand shadow-sm shadow-brand-shadow/10">
                <div className="relative h-28 bg-brand">
                  <Image src="/images/events/open-air.webp" alt="" fill sizes="(max-width: 767px) 100vw, 380px" className="object-cover object-[center_43%]" />
                  <div className="absolute inset-0 bg-linear-to-t from-brand-deep/60 to-transparent" />
                </div>
                <div className="p-5">
                  <h2 id="customer-ai-title" className="text-lg font-semibold tracking-tight">Find a match with AI Ask</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-brand/85">Search with your date, group size and budget.</p>
                  <Link href="/recommendations" className="mt-4 inline-flex items-center gap-3 rounded-full bg-citrus px-4 py-2 text-sm font-semibold text-on-citrus outline-offset-4 hover:bg-citrus-hover focus-visible:outline-2 focus-visible:outline-citrus">
                    Open AI Ask <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </section>
            </div>
          </div>

          <section id="account-profile" tabIndex={-1} aria-labelledby="customer-profile-title" className={`${panel} scroll-mt-26`}>
            <header className="border-b border-line px-5 py-4">
              <h2 id="customer-profile-title" className="text-lg font-semibold tracking-tight">Account profile</h2>
            </header>
            <div className="grid divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className="min-w-0 p-5">
                <h3 className="font-semibold">Personal details</h3>
                <AccountProfileForm account={account} />
              </div>
              <div className="min-w-0 p-5">
                <h3 className="font-semibold">Profile image</h3>
                <p className="mt-1 text-sm text-moss">This photo appears beside your name in the navigation bar.</p>
                <AccountImageUpload kind="profile" apiBase={apiUrl("").href} path="customer/profile/image" image={account.image} initials={initials} />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
