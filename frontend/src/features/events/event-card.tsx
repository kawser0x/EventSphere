import Image from "next/image";
import Link from "next/link";
import { categoryName, formatEventDate, formatEventPrice, type CatalogEvent } from "./catalog";

type Recommendation = { date: string; groupSize: string; total: string; reason: string; overBudgetBy?: string };

export function EventCard({ event, recommendation, canBook = true }: { event: CatalogEvent; recommendation?: Recommendation; canBook?: boolean }) {
  const eventHref = `/events/${event.slug}`;
  const bookingQuery = recommendation && canBook ? new URLSearchParams({ quantity: recommendation.groupSize, date: recommendation.date }) : null;

  return (
    <article className="h-full">
      <Link
        href={bookingQuery ? `${eventHref}?${bookingQuery}#booking` : eventHref}
        className="group flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-line bg-surface outline-offset-4 transition-shadow hover:shadow-[0_12px_32px_-16px_rgba(23,57,44,0.32)] focus-visible:outline-2 focus-visible:outline-forest"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-cream-shade">
          <Image
            src={event.image}
            alt=""
            unoptimized={event.uploadedCover}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 390px"
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105"
          />
          <span className="absolute left-4 top-4 rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-forest">
            {categoryName(event.category)}
          </span>
        </div>
        <div className="flex grow flex-col px-5 pb-5 pt-4 sm:px-6">
          <p className="text-xs font-semibold text-moss">
            {event.type === "service" && recommendation ? (
              <time dateTime={recommendation.date}>{formatEventDate(`${recommendation.date}T00:00:00+06:00`)}</time>
            ) : <time dateTime={event.date}>{event.type === "service" ? "From " : ""}{formatEventDate(event.date)}</time>}
            <span aria-hidden="true" className="mx-2">·</span>
            {event.type === "ticketed" ? "Ticketed event" : "Service package"}
          </p>
          <h3 className="mt-2 wrap-anywhere text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{event.title}</h3>
          <p className="mt-1.5 wrap-anywhere text-sm leading-relaxed text-moss">{event.venue} · {event.location}</p>
          {typeof event.organizerRating === "number" && (
            <p className="mt-2 text-xs font-medium text-moss">
              <span aria-hidden="true" className="text-warning">★ </span>
              Organizer rated {event.organizerRating.toFixed(1)} / 5 ({event.organizerReviewCount})
            </p>
          )}
          {recommendation && <p className="mt-3 wrap-anywhere rounded-xl bg-cream-shade p-3 text-sm leading-relaxed text-moss">{recommendation.reason}</p>}
          {recommendation?.overBudgetBy && (
            <p className="mt-3 w-fit rounded-full bg-warning-surface px-3 py-1 text-xs font-semibold text-warning">
              {formatEventPrice(recommendation.overBudgetBy)} over budget
            </p>
          )}
          <div className="mt-auto flex items-center justify-between gap-4 pt-5">
            <p className="text-lg font-semibold tracking-tight">
              {formatEventPrice(recommendation?.total ?? event.price)}
              <span className="ml-1.5 text-xs font-medium tracking-normal text-moss">
                {recommendation ? "total" : event.type === "ticketed" ? "/ ticket" : "/ package"}
              </span>
            </p>
            {recommendation ? <span className="shrink-0 rounded-full bg-citrus px-3 py-2 text-xs font-semibold text-on-citrus">
              {canBook ? "Book now" : "View listing"}
            </span> : <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-cream-shade text-base transition-colors group-hover:bg-citrus group-hover:text-on-citrus"
            >
              →
            </span>}
          </div>
        </div>
      </Link>
    </article>
  );
}
