import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { listEvents } from "@/features/events/api";
import { eventCategories } from "@/features/events/catalog";
import { CatalogUnavailable } from "@/features/events/catalog-unavailable";
import { EventCard } from "@/features/events/event-card";
import { EventGridLoading } from "@/features/events/event-grid-loading";
import { HomeBlogSection } from "@/features/home/home-blog-section";
import { HomeSections } from "@/features/home/home-sections";

async function FeaturedEvents() {
  const perPage = 3;
  const featured = await listEvents({ featured: true, perPage }).catch(() => null);
  const selection = featured?.events.length ? featured : await listEvents({ perPage }).catch(() => null);

  if (!selection) return <CatalogUnavailable message="Featured events are temporarily unavailable." />;
  if (selection.events.length === 0) return <p className="text-moss">No events have been published yet.</p>;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {selection.events.map((event) => <EventCard key={event.id} event={event} />)}
    </div>
  );
}

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-5 pb-16 pt-6 sm:px-8 lg:space-y-18 lg:px-12 lg:pb-20 lg:pt-8">
      <section className="relative isolate flex min-h-[28rem] items-center overflow-hidden rounded-[2rem] bg-brand-deep text-on-brand lg:min-h-[31rem]">
        <Image
          src="/images/events/hero.webp"
          alt=""
          fill
          preload
          sizes="(max-width: 1280px) 100vw, 1184px"
          className="object-cover object-[63%_center]"
        />
        <div className="absolute inset-0 bg-brand-deep/70 md:bg-transparent md:bg-linear-to-r md:from-brand-deep/95 md:via-brand-deep/65 md:to-brand-deep/5" />

        <div className="relative z-10 max-w-[43rem] px-7 py-16 sm:px-12 lg:px-16">
          <h1 className="text-[clamp(2.75rem,6.4vw,5.2rem)] font-semibold leading-[0.99] tracking-[-0.065em]">
            Find your next <span className="text-citrus">great event.</span>
          </h1>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-on-brand/90 sm:text-lg">
            Discover concerts, celebrations, and event services across Bangladesh.
          </p>
          <Link
            href="/explore"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-citrus px-5 py-3.5 text-sm font-semibold text-on-citrus outline-offset-4 transition-colors hover:bg-citrus-hover focus-visible:outline-2 focus-visible:outline-citrus sm:px-6"
          >
            Explore events <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section id="categories" aria-labelledby="categories-title" className="scroll-mt-28">
        <h2 id="categories-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Browse by category
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {eventCategories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/explore?category=${category.id}`}
                className="group flex h-full flex-col gap-4 rounded-[1.2rem] border border-line bg-surface p-4 outline-offset-4 transition-colors hover:border-forest/40 focus-visible:outline-2 focus-visible:outline-forest"
              >
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-xl bg-cream-shade text-2xl leading-none text-forest transition-colors group-hover:bg-citrus group-hover:text-on-citrus"
                >
                  {category.symbol}
                </span>
                <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                  {category.name}
                  <span aria-hidden="true" className="font-normal text-moss">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 id="featured-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Featured events
          </h2>
          <Link href="/explore" className="rounded-sm text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
            View all events <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="mt-5">
          <Suspense fallback={<EventGridLoading />}>
            <FeaturedEvents />
          </Suspense>
        </div>
      </section>

      <HomeSections />
      <HomeBlogSection />
    </div>
  );
}
