import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listEvents, type EventFilters } from "@/features/events/api";
import { eventCategories, eventSorts, type EventSort } from "@/features/events/catalog";
import { CatalogUnavailable } from "@/features/events/catalog-unavailable";
import { EventCard } from "@/features/events/event-card";
import { EventGridLoading } from "@/features/events/event-grid-loading";

export const metadata: Metadata = {
  title: "Explore events | EventSphere",
  description: "Find events and service packages across Bangladesh by date, group size, location, and budget.",
};

function firstValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function calendarDate(value: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : "";
}

function boundedInteger(value: string, maximum: number) {
  return /^[1-9]\d{0,9}$/.test(value) && Number(value) <= maximum ? Number(value) : undefined;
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
  if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) params.set("dateTo", filters.dateTo);
  if (filters.groupSize) params.set("groupSize", String(filters.groupSize));
  if (filters.minRating) params.set("minRating", String(filters.minRating));
  if (filters.sort && filters.sort !== "date_asc") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/explore?${query}` : "/explore";
}

async function EventResults({ filters }: { filters: EventFilters }) {
  const result = await listEvents(filters).catch(() => null);

  if (!result) return <CatalogUnavailable message="Events are temporarily unavailable." />;

  const { events, pagination } = result;
  const { page, total, total_pages } = pagination;
  const hasFilters = Boolean(filters.query || filters.category || filters.location || filters.maxPrice
    || filters.dateFrom || filters.dateTo || filters.groupSize || filters.minRating);

  return (
    <>
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {total} {total === 1 ? "event" : "events"}
        </h2>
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
  const fromInput = firstValue(params.dateFrom);
  const toInput = firstValue(params.dateTo);
  const dateFrom = calendarDate(fromInput);
  const dateTo = calendarDate(toInput);
  const groupSize = boundedInteger(firstValue(params.groupSize), 1000000);
  const minRating = boundedInteger(firstValue(params.minRating), 5);
  const sortInput = firstValue(params.sort);
  const sort = Object.hasOwn(eventSorts, sortInput) ? sortInput as EventSort : "date_asc";
  const page = boundedInteger(firstValue(params.page), 2147483647) ?? 1;
  const filters = { query, category: category?.id, location, maxPrice, dateFrom, dateTo, groupSize, minRating, sort, page };
  const dateError = (fromInput && !dateFrom) || (toInput && !dateTo) ? "Enter valid calendar dates."
    : dateFrom && dateTo && dateFrom > dateTo ? "Choose an end date on or after the start date." : "";
  const filtered = pageUrl(filters, 1) !== "/explore" || Boolean(dateError);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9">
        <div>
          <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">Explore events</h1>
          <p className="mt-3 text-moss">Find events and services across Bangladesh.</p>
        </div>
        <Link href="/recommendations" className="rounded-full bg-citrus px-4 py-2.5 text-sm font-semibold text-forest outline-offset-4 hover:bg-citrus-hover focus-visible:outline-2">Get recommendations</Link>
      </div>

      <form
        key={JSON.stringify({ ...filters, page: 1 })}
        action="/explore"
        method="get"
        aria-label="Filter events"
        className="rounded-[1.5rem] border border-line bg-white p-4 shadow-sm shadow-forest/5 sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid min-w-0 content-start gap-2 text-sm font-semibold sm:col-span-2">
            Search events
            <input type="search" name="q" maxLength={120} defaultValue={query} placeholder="Event, venue, or organizer" className={controlStyles} />
          </label>
          <div className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            <label htmlFor="explore-category">Category</label>
            <select id="explore-category" name="category" defaultValue={category?.id ?? ""} className={controlStyles}>
              <option value="">All categories</option>
              {eventCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <label className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            Location
            <input type="text" name="location" maxLength={160} defaultValue={location} placeholder="District or area" className={controlStyles} />
          </label>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <label className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            From date
            <input type="date" name="dateFrom" min="1000-01-01" max="9999-12-31" defaultValue={dateFrom}
              aria-describedby={dateError ? "explore-date-error" : undefined} className={controlStyles} />
          </label>
          <label className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            To date
            <input type="date" name="dateTo" min="1000-01-01" max="9999-12-31" defaultValue={dateTo}
              aria-describedby={dateError ? "explore-date-error" : undefined} className={controlStyles} />
          </label>
          <label className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            Group size
            <input type="number" name="groupSize" min={1} max={1000000} step={1} defaultValue={groupSize} placeholder="People" className={controlStyles} />
          </label>
          <label className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            Max price (BDT)
            <input type="number" name="maxPrice" min={0} max={9999999999.99} step={0.01} defaultValue={maxPrice}
              placeholder="Any price" className={controlStyles} />
          </label>
          <div className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            <label htmlFor="explore-rating">Organizer rating</label>
            <select id="explore-rating" name="minRating" defaultValue={minRating ?? ""} className={controlStyles}>
              <option value="">Any rating</option>
              {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5 and up</option>)}
            </select>
          </div>
          <div className="grid min-w-0 content-start gap-2 text-sm font-semibold">
            <label htmlFor="explore-sort">Sort by</label>
            <select id="explore-sort" name="sort" defaultValue={sort} className={controlStyles}>
              {Object.entries(eventSorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>
        {dateError && <p id="explore-date-error" role="alert" className="mt-3 text-sm text-red-700">{dateError}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-moss">Dates use Dhaka time.</p>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-4">
            {filtered && <Link href="/explore" className="text-sm font-semibold underline underline-offset-4">Reset filters</Link>}
            <button type="submit"
              className="h-11 rounded-xl bg-forest px-5 text-sm font-semibold text-cream outline-offset-4 hover:bg-deep-forest focus-visible:outline-2 focus-visible:outline-forest">
              Apply filters
            </button>
          </div>
        </div>
      </form>

      {!dateError && <section aria-label="Event results" className="mt-9">
        <Suspense key={JSON.stringify(filters)} fallback={<EventGridLoading />}>
          <EventResults filters={filters} />
        </Suspense>
      </section>}
    </div>
  );
}
