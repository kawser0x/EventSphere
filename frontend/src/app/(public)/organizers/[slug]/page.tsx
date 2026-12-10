import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogUnavailable } from "@/features/events/catalog-unavailable";
import { categoryName } from "@/features/events/catalog";
import { EventCard } from "@/features/events/event-card";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { organizerCategories } from "@/features/organizers/application";
import { getPublicOrganizer } from "@/features/organizers/public-organizer";
import { PublicReviewSection, Rating } from "@/features/reviews/public-reviews";
import { apiUrl } from "@/lib/api-url";

function pageNumber(value: string | string[] | undefined) {
  return typeof value === "string" && /^[1-9][0-9]{0,8}$/.test(value) ? Number(value) : 1;
}

function profileUrl(slug: string, eventPage: number, reviewPage: number, section: "listings" | "reviews") {
  const params = new URLSearchParams();
  if (eventPage > 1) params.set("eventPage", String(eventPage));
  if (reviewPage > 1) params.set("reviewPage", String(reviewPage));
  const query = params.toString();
  return `/organizers/${slug}${query ? `?${query}` : ""}#${section}`;
}

export async function generateMetadata({ params, searchParams }: PageProps<"/organizers/[slug]">): Promise<Metadata> {
  const [{ slug }, pages] = await Promise.all([params, searchParams]);
  const data = await getPublicOrganizer(slug, pageNumber(pages.eventPage), pageNumber(pages.reviewPage)).catch(() => null);
  return { title: data ? `${data.profile.business_name} | EventSphere` : "Organizer | EventSphere" };
}

export default async function OrganizerProfilePage({ params, searchParams }: PageProps<"/organizers/[slug]">) {
  const [{ slug }, pages] = await Promise.all([params, searchParams]);
  const result = await getPublicOrganizer(slug, pageNumber(pages.eventPage), pageNumber(pages.reviewPage)).catch(() => undefined);
  if (result === undefined) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        <h1 className="mb-5 text-3xl font-semibold">Organizer profile</h1>
        <CatalogUnavailable message="This organizer’s profile is temporarily unavailable." />
      </div>
    );
  }
  if (!result) notFound();

  const { profile, events, reviews } = result;
  const categories = organizerCategories(profile);
  const rating = reviews.meta.organizer_rating;
  const eventPage = events.meta.page;
  const reviewPage = reviews.meta.page;

  return (
    <div className="mx-auto max-w-7xl px-5 pt-7 pb-16 sm:px-8 lg:px-12">
      <Link href="/explore" className="text-sm font-semibold underline underline-offset-4">Back to Explore</Link>
      <header className="relative isolate mt-5 overflow-hidden rounded-[1.65rem] bg-brand-deep p-6 text-on-brand sm:p-8 lg:p-10">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#365b48_0%,transparent_72%)]" />
        <div className="grid min-w-0 gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-citrus px-3 py-1 text-xs font-semibold text-on-citrus">Verified organizer</span>
            <div className="mt-4 flex items-center gap-4">
              {profile.logo_path && <Image src={apiUrl(profile.logo_path).href} alt="Business logo" width={72} height={72} unoptimized
                className="size-13 shrink-0 rounded-xl bg-surface object-contain p-1.5 sm:size-[4.5rem]" />}
              <h1 className="min-w-0 wrap-anywhere text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">{profile.business_name}</h1>
            </div>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-on-brand/85">
              <span>{profile.district ? `${profile.district}, Bangladesh` : "Bangladesh"}</span>
              {categories.length > 0 && <span>{categories.map(categoryName).join(", ")}</span>}
            </p>
            {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed text-on-brand">{profile.bio}</p>}
          </div>
          <dl className="grid w-full min-w-0 max-w-96 grid-cols-2 overflow-hidden rounded-2xl border border-white/15 bg-surface text-forest md:min-w-64">
            <div className="min-w-0 border-r border-line p-4">
              <dt className="text-xs text-moss">Published listings</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">{events.meta.total}</dd>
            </div>
            <div className="min-w-0 p-4">
              <dt className="text-xs text-moss">Organizer rating</dt>
              <dd className="mt-1">
                {rating.average === null ? <span className="text-sm font-medium">No ratings yet</span> : <Rating value={rating.average} />}
              </dd>
              {rating.count > 0 && <dd className="mt-1 text-xs text-moss">{rating.count} {rating.count === 1 ? "review" : "reviews"}</dd>}
            </div>
          </dl>
        </div>
      </header>
      <nav aria-label="Organizer profile sections" className="mt-5 flex flex-wrap gap-2">
        <a href="#listings" className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold hover:border-forest/50">Listings</a>
        <a href="#reviews" className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold hover:border-forest/50">Reviews</a>
      </nav>
      <div className="mt-6 grid min-w-0 gap-7 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section id="listings" aria-labelledby="organizer-listings" className="min-w-0 scroll-mt-24">
          <h2 id="organizer-listings" className="text-2xl font-semibold tracking-tight">Published listings</h2>
          {events.data.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-line bg-surface p-5 text-sm text-moss">
              {events.meta.total === 0 ? "No published listings yet." : (
                <Link href={profileUrl(slug, 1, reviewPage, "listings")} className="font-semibold underline underline-offset-4">Go to the first listings page</Link>
              )}
            </div>
          ) : (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {events.data.map((event) => <EventCard key={event.id} event={event} />)}
              </div>
              <ListingPaginationNav pagination={events.meta} href={(number) => profileUrl(slug, number, reviewPage, "listings")} />
            </>
          )}
        </section>
        <PublicReviewSection reviews={reviews} organizer pageHref={(number) => profileUrl(slug, eventPage, number, "reviews")} />
      </div>
    </div>
  );
}
