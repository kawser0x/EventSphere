import type { Metadata } from "next";
import Link from "next/link";
import { eventCategories, filterEvents } from "@/features/events/catalog";
import { EventCard } from "@/features/events/event-card";

export const metadata: Metadata = {
  title: "Explore events | EventSphere",
  description: "Browse events and service packages around Dhaka by category and budget.",
};

function firstValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

const controlStyles =
  "h-12 w-full min-w-0 rounded-xl border border-line bg-cream px-3.5 text-sm text-forest outline-offset-2 placeholder:text-moss focus-visible:outline-2 focus-visible:outline-forest";

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const params = await searchParams;
  const query = firstValue(params.q).slice(0, 120);
  const category = eventCategories.find((item) => item.id === firstValue(params.category));
  const priceInput = firstValue(params.maxPrice);
  const maxPrice = /^\d{1,12}$/.test(priceInput) ? Number(priceInput) : undefined;
  const results = filterEvents({ query, category: category?.id, maxPrice });
  const hasFilters = Boolean(query || category || maxPrice !== undefined);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="mb-7 sm:mb-9">
        <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">Explore events</h1>
        <p className="mt-3 text-moss">Browse sample event and service listings across Dhaka.</p>
      </div>

      <form
        key={JSON.stringify([query, category?.id, maxPrice])}
        action="/explore"
        method="get"
        aria-label="Filter events"
        className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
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
          Maximum price (BDT)
          <input
            type="number"
            name="maxPrice"
            min={0}
            max={999999999999}
            step={1}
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

      <section aria-labelledby="results-title" className="mt-9">
        <div className="mb-5 flex items-baseline justify-between gap-3">
          <h2 id="results-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
            {results.length} {results.length === 1 ? "event" : "events"}
          </h2>
          {hasFilters && (
            <Link href="/explore" className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
              Reset filters
            </Link>
          )}
        </div>
        {results.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((event) => <EventCard key={event.id} event={event} />)}
          </div>
        ) : (
          <p className="rounded-[1.35rem] border border-line bg-white px-6 py-10 text-center text-moss">
            No events match your filters. Try a broader search or a higher price limit.
          </p>
        )}
      </section>
    </div>
  );
}
