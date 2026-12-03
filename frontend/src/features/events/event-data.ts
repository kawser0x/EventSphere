import type { CatalogEvent, EventCategory } from "./catalog";

export type ApiEvent = Pick<CatalogEvent, "id" | "slug" | "title" | "description" | "category" | "type" | "venue" | "location" | "price" | "capacity" | "revision"> & {
  event_date: string;
  organizer_name: string;
  organizer_slug: string;
  organizer_rating?: number | null;
  organizer_review_count?: number;
  cover_revision: number | null;
};

const artwork: Record<EventCategory["id"], Pick<CatalogEvent, "image" | "imageAlt">> = {
  birthday: { image: "/images/events/little-lanterns.webp", imageAlt: "An illustrated birthday setup with a cake and pastel balloons" },
  wedding: { image: "/images/events/garden-wedding.webp", imageAlt: "A garden wedding aisle leading to a floral arch" },
  concert: { image: "/images/events/open-air.webp", imageAlt: "An outdoor concert crowd beneath violet and amber lights" },
  corporate: { image: "/images/events/design-forum.webp", imageAlt: "A conference speaker presenting to an audience" },
  cultural: { image: "/images/events/heritage-walk.webp", imageAlt: "A group walking past historic buildings in Bangladesh" },
  others: { image: "/images/events/coffee-clay.webp", imageAlt: "Hands shaping clay beside handmade ceramics" },
};

export function catalogEventFromApi({
  event_date, organizer_name, organizer_slug, organizer_rating, organizer_review_count, cover_revision, ...event
}: ApiEvent, apiBase: string): CatalogEvent {
  const cover = cover_revision ? {
    image: new URL(`events/${encodeURIComponent(event.slug)}/cover/${cover_revision}`, apiBase).href,
    imageAlt: `Cover image for ${event.title}`,
    uploadedCover: true,
  } : artwork[event.category];

  return {
    ...event, date: event_date, organizer: organizer_name, organizerSlug: organizer_slug,
    organizerRating: organizer_rating, organizerReviewCount: organizer_review_count, ...cover,
  };
}
