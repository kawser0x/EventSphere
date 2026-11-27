import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listEvents, type EventFilters } from "@/features/events/api";
import { eventCategories } from "@/features/events/catalog";
import { CatalogUnavailable } from "@/features/events/catalog-unavailable";
import { EventCard } from "@/features/events/event-card";
import { EventGridLoading } from "@/features/events/event-grid-loading";

export const metadata: Metadata = {
  title: "Explore events | EventSphere",
  description: "Browse events and service packages across Bangladesh by location, category, and budget.",
};

function firstValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

const controlStyles =
  "h-12 w-full min-w-0 rounded-xl border border-line bg-cream px-3.5 text-sm text-forest outline-offset-2 placeholder:text-moss focus-visible:outline-2 focus-visible:outline-forest";

const pageLinkStyles =
  "rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold outline-offset-4 hover:border-forest/50 focus-visible:outline-2";

function pageUrl(filters: EventFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.category) params.set("category", filters.category);
  if (filters.location) params.set("location", filters.location);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/explore?${query}` : "/explore";
}

async function EventResults({ filters }: { filters: EventFilters }) {
  const result = await listEvents(filters).catch(() => null);

  if (!result) return <CatalogUnavailable message="Events are temporarily unavailable." />;

  const { events, pagination } = result;
  const { page, total, total_pages } = pagination;
  const hasFilters = Boolean(filters.query || filters.category || filters.location || filters.maxPrice);

  return (
    <>
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {total} {total === 1 ? "event" : "events"}
        </h2>
        {hasFilters && (
          <Link href="/explore" className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
            Reset filters
          </Link>
        )}
      </div>
      {events.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      ) : (
        <div className="rounded-[1.35rem] border border-line bg-white px-6 py-10 text-center text-moss">
          <p>
            {total > 0
              ? "This page has no events."
              : hasFilters ? "No events match your filters." : "There are no published events yet."}
          </p>
          {total > 0 && (
            <Link href={pageUrl(filters, 1)} className="mt-4 inline-block font-semibold text-forest underline underline-offset-4">
              Go to the first page
            </Link>
          )}
        </div>
      )}
      {events.length > 0 && total_pages > 1 && (
        <nav aria-label="Event pages" className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {page > 1 && <Link href={pageUrl(filters, page - 1)} className={pageLinkStyles}>Previous</Link>}
          <span className="text-sm text-moss">Page {page} of {total_pages}</span>
          {page < total_pages && <Link href={pageUrl(filters, page + 1)} className={pageLinkStyles}>Next</Link>}
        </nav>
      )}
    </>
  );
}

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const params = await searchParams;
  const query = firstValue(params.q).slice(0, 120);
  const category = eventCategories.find((item) => item.id === firstValue(params.category));
  const location = firstValue(params.location).slice(0, 160);
  const priceInput = firstValue(params.maxPrice).replace(/^\./, "0.");
  const maxPrice = /^\d{1,10}(?:\.\d{1,2})?$/.test(priceInput) ? priceInput : "";
  const pageInput = firstValue(params.page);
  const page = /^[1-9]\d{0,9}$/.test(pageInput) && Number(pageInput) <= 2147483647 ? Number(pageInput) : 1;
  const filters = { query, category: category?.id, location, maxPrice, page };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="mb-7 sm:mb-9">
        <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">Explore events</h1>
        <p className="mt-3 text-moss">Find events and services across Bangladesh.</p>
      </div>

      <form
        key={JSON.stringify([query, category?.id, location, maxPrice])}
        action="/explore"
        method="get"
        aria-label="Filter events"
        className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.45fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end"
      >
        <label className="grid content-start gap-2 text-sm font-semibold">
          Search events
          <input
            type="search"
            name="q"
            maxLength={120}
            defaultValue={query}
            placeholder="Event, venue, or organizer"
            className={controlStyles}
          />
        </label>
        <label className="grid content-start gap-2 text-sm font-semibold">
          Category
          <select name="category" defaultValue={category?.id ?? ""} className={controlStyles}>
            <option value="">All categories</option>
            {eventCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="grid content-start gap-2 text-sm font-semibold">
          Location
          <input
            type="text"
            name="location"
            maxLength={160}
            defaultValue={location}
            placeholder="District or area"
            className={controlStyles}
          />
        </label>
        <label className="grid content-start gap-2 text-sm font-semibold">
          Maximum price (BDT)
          <input
            type="number"
            name="maxPrice"
            min={0}
            max={9999999999.99}
            step={0.01}
            defaultValue={maxPrice}
            placeholder="Any price"
            className={controlStyles}
          />
        </label>
        <button
          type="submit"
          className="h-12 cursor-pointer rounded-xl bg-forest px-5 text-sm font-semibold text-cream outline-offset-4 transition-colors hover:bg-deep-forest focus-visible:outline-2 focus-visible:outline-forest"
        >
          Apply filters
        </button>
      </form>

      <section aria-label="Event results" className="mt-9">
        <Suspense key={JSON.stringify(filters)} fallback={<EventGridLoading />}>
          <EventResults filters={filters} />
        </Suspense>
      </section>
    </div>
  );
}
