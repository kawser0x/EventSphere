import "server-only";

import { cache } from "react";
import { apiUrl } from "@/lib/api-url";
import type { CatalogEvent, EventCategory, EventSort } from "./catalog";

export type ApiEvent = Pick<CatalogEvent, "id" | "slug" | "title" | "description" | "category" | "type" | "venue" | "location" | "price" | "capacity" | "revision"> & {
  event_date: string;
  organizer_name: string;
  organizer_slug: string;
  organizer_rating?: number | null;
  organizer_review_count?: number;
  cover_revision: number | null;
};

type Pagination = { page: number; per_page: number; total: number; total_pages: number };

export type EventFilters = {
  query?: string;
  category?: EventCategory["id"];
  location?: string;
  maxPrice?: string;
  dateFrom?: string;
  dateTo?: string;
  groupSize?: number;
  minRating?: number;
  sort?: EventSort;
  page?: number;
  perPage?: number;
  featured?: boolean;
};

const artwork: Record<EventCategory["id"], Pick<CatalogEvent, "image" | "imageAlt">> = {
  birthday: { image: "/images/events/little-lanterns.webp", imageAlt: "An illustrated birthday setup with a cake and pastel balloons" },
  wedding: { image: "/images/events/garden-wedding.webp", imageAlt: "A garden wedding aisle leading to a floral arch" },
  concert: { image: "/images/events/open-air.webp", imageAlt: "An outdoor concert crowd beneath violet and amber lights" },
  corporate: { image: "/images/events/design-forum.webp", imageAlt: "A conference speaker presenting to an audience" },
  cultural: { image: "/images/events/heritage-walk.webp", imageAlt: "A group walking past historic buildings in Bangladesh" },
  others: { image: "/images/events/coffee-clay.webp", imageAlt: "Hands shaping clay beside handmade ceramics" },
};

export function toCatalogEvent({
  event_date, organizer_name, organizer_slug, organizer_rating, organizer_review_count, cover_revision, ...event
}: ApiEvent): CatalogEvent {
  const cover = cover_revision ? {
    image: apiUrl(`events/${encodeURIComponent(event.slug)}/cover/${cover_revision}`).href,
    imageAlt: `Cover image for ${event.title}`,
    uploadedCover: true,
  } : artwork[event.category];

  return {
    ...event, date: event_date, organizer: organizer_name, organizerSlug: organizer_slug,
    organizerRating: organizer_rating, organizerReviewCount: organizer_review_count, ...cover,
  };
}

function request(path: string, params?: URLSearchParams) {
  return fetch(apiUrl(path, params), {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
}

export async function listEvents(filters: EventFilters = {}) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.category) params.set("category", filters.category);
  if (filters.location) params.set("location", filters.location);
  if (filters.maxPrice) params.set("max_price", filters.maxPrice);
  if (filters.dateFrom) params.set("date_from", filters.dateFrom);
  if (filters.dateTo) params.set("date_to", filters.dateTo);
  if (filters.groupSize) params.set("group_size", String(filters.groupSize));
  if (filters.minRating) params.set("min_rating", String(filters.minRating));
  if (filters.sort && filters.sort !== "date_asc") params.set("sort", filters.sort);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.perPage) params.set("per_page", String(filters.perPage));
  if (filters.featured) params.set("featured", "1");

  const response = await request("events", params);
  if (!response.ok) throw new Error(`Event list returned HTTP ${response.status}`);

  const payload: { data: ApiEvent[]; meta: Pagination } = await response.json();
  return { events: payload.data.map(toCatalogEvent), pagination: payload.meta };
}

export const getEvent = cache(async (id: string) => {
  const response = await request(`events/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Event details returned HTTP ${response.status}`);

  const payload: { data: ApiEvent } = await response.json();
  return toCatalogEvent(payload.data);
});
