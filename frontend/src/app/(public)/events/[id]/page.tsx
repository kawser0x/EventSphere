import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAvailability } from "@/features/bookings/availability";
import { BookingForm } from "@/features/bookings/booking-form";
import { getEvent } from "@/features/events/api";
import {
  categoryName,
  formatEventDate,
  formatEventPrice,
  formatEventTime,
} from "@/features/events/catalog";
import { CatalogUnavailable } from "@/features/events/catalog-unavailable";
import { SaveEventButton } from "@/features/events/save-event-button";
import { organizerSaveClass } from "@/features/organizers/form-styles";
import { getPublicReviews, PublicReviewSection } from "@/features/reviews/public-reviews";
import { apiUrl } from "@/lib/api-url";
import { fetchAccountData } from "@/lib/api-profile";
import { getSession } from "@/lib/auth-session";

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = await getEvent(id).catch(() => undefined);

  return event ? { title: `${event.title} | EventSphere`, description: event.description } : {};
}

export default async function EventPage({ params, searchParams }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const event = await getEvent(id).catch(() => undefined);

  if (event === undefined) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        <h1 className="mb-5 text-3xl font-semibold tracking-tight">Event details</h1>
        <CatalogUnavailable message="This event’s details are temporarily unavailable." />
      </div>
    );
  }

  if (!event) notFound();

  const ticketed = event.type === "ticketed";
  const { reviewPage, quantity, date } = await searchParams;
  const initialQuantity = typeof quantity === "string" && /^[1-9][0-9]{0,6}$/.test(quantity) && Number(quantity) <= 1000000 ? quantity : undefined;
  const initialDate = !ticketed && typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date ? date : undefined;
  const page = typeof reviewPage === "string" && /^[1-9][0-9]{0,8}$/.test(reviewPage) ? reviewPage : "1";
  const [inventory, session, reviews] = await Promise.all([
    getAvailability(event.id).catch(() => null),
    getSession().catch(() => null),
    getPublicReviews(event.id, page).catch(() => null),
  ]);
  const customer = session && (session.user.role ?? "user") === "user";
  const saved = customer ? await fetchAccountData<{ data: { saved: boolean } }>(`saved-events/${event.id}`).catch(() => null) : null;
  const serviceFrom = inventory?.earliest_date ? `${inventory.earliest_date}T00:00:00+06:00` : event.date;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-16 pt-7 sm:px-8 sm:pt-9 lg:px-12">
      <Link href="/explore" className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
        <span aria-hidden="true">←</span> Back to Explore
      </Link>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-10">
        <article>
          <div className="relative aspect-[16/9] overflow-hidden rounded-[1.65rem] bg-cream-shade">
            <Image
              src={event.image}
              alt={event.imageAlt}
              unoptimized={event.uploadedCover}
              fill
              sizes="(max-width: 1023px) 100vw, 725px"
              preload
              className="object-cover"
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="rounded-full bg-citrus px-3 py-1.5 text-on-citrus">{categoryName(event.category)}</span>
            <span className="rounded-full border border-line bg-surface px-3 py-1.5 text-moss">
              {ticketed ? "Ticketed event" : "Service package"}
            </span>
          </div>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-[-0.05em] sm:text-5xl">
            {event.title}
          </h1>
          <div id="save-event" className="mt-3 flex scroll-mt-24 flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 wrap-anywhere text-sm font-medium text-moss">
              Organized by{" "}
              <Link href={`/organizers/${event.organizerSlug}`} className="font-semibold text-forest underline underline-offset-4">
                {event.organizer}
              </Link>
            </p>
            {customer && saved && <SaveEventButton key={event.id} apiBase={apiUrl("").href} eventId={event.id} initiallySaved={saved.data.saved} />}
            {customer && !saved && <p className="text-sm text-moss">We couldn’t load the saved status. Refresh to try again.</p>}
            {!session && <Link href={`/login?returnTo=${encodeURIComponent(`/events/${event.slug}#save-event`)}`}
              className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold hover:border-forest/50">Sign in to save</Link>}
          </div>

          <section aria-labelledby="about-title" className="mt-8 border-t border-line pt-6">
            <h2 id="about-title" className="text-2xl font-semibold tracking-tight">About the event</h2>
            <p className="mt-3 max-w-[65ch] whitespace-pre-wrap wrap-anywhere leading-relaxed text-moss">{event.description}</p>
          </section>
          <PublicReviewSection reviews={reviews} pageHref={(pageNumber) => `/events/${event.slug}?reviewPage=${pageNumber}#reviews`} />
        </article>

        <aside aria-labelledby="details-title" className="rounded-[1.65rem] border border-line bg-surface p-6 sm:p-7 lg:sticky lg:top-28">
          <h2 id="details-title" className="text-xl font-semibold tracking-tight">Event details</h2>
          <dl className="mt-5 divide-y divide-line">
            <div className="pb-4">
              <dt className="text-sm font-medium text-moss">Price</dt>
              <dd className="mt-1 text-3xl font-semibold tracking-tight">
                {formatEventPrice(event.price)}
                <span className="ml-2 text-sm font-medium tracking-normal text-moss">
                  {ticketed ? "per ticket" : "per package"}
                </span>
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-sm font-medium text-moss">{ticketed ? "Date and time" : "Available from"}</dt>
              <dd className="mt-1 font-semibold">
                {ticketed ? <time dateTime={event.date}>{formatEventDate(event.date)} · {formatEventTime(event.date)}</time>
                  : <time dateTime={serviceFrom}>{formatEventDate(serviceFrom)}</time>}
                <span className="block text-sm font-normal text-moss">Dhaka time</span>
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-sm font-medium text-moss">Venue</dt>
              <dd className="mt-1 font-semibold">
                {event.venue}
                <span className="block text-sm font-normal text-moss">{event.location}</span>
              </dd>
            </div>
            <div className="pt-4">
              <dt className="text-sm font-medium text-moss">{ticketed ? "Capacity" : "Guest capacity"}</dt>
              <dd className="mt-1 font-semibold">
                {ticketed ? `${event.capacity} seats` : `Up to ${event.capacity} guests`}
              </dd>
            </div>
          </dl>
          <section id="booking" aria-labelledby="booking-title" className="mt-5 scroll-mt-24 space-y-3 border-t border-line pt-5">
            <h2 id="booking-title" className="text-lg font-semibold">{ticketed ? "Book tickets" : "Book this package"}</h2>
            {!inventory ? (
              <p className="text-sm text-moss">We couldn’t load booking availability. Refresh to try again.</p>
            ) : customer ? (
              <BookingForm key={`${event.id}:${initialQuantity ?? ""}:${initialDate ?? ""}`}
                event={{ id: event.id, type: event.type, price: event.price, revision: event.revision }}
                inventory={inventory} apiBase={apiUrl("").href} initialQuantity={initialQuantity} initialDate={initialDate} />
            ) : ticketed && !inventory.available ? (
              <p className="text-sm text-moss">Tickets are currently unavailable.</p>
            ) : session ? (
              <p className="text-sm text-moss">Sign in with a customer account to make a booking.</p>
            ) : (
              <Link href={`/login?returnTo=${encodeURIComponent(`/events/${event.slug}#booking`)}`}
                className={`${organizerSaveClass} w-full justify-center`}>Sign in to book</Link>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
