import "server-only";

import { cache } from "react";
import { toCatalogEvent, type ApiEvent } from "@/features/events/api";
import type { ListingPagination } from "@/features/events/management";
import type { PublicReviews } from "@/features/reviews/review";
import { apiUrl } from "@/lib/api-url";
import type { OrganizerCategory } from "./application";

type OrganizerResponse = {
  profile: {
    slug: string;
    business_name: string;
    district: string | null;
    category_specialization: OrganizerCategory | null;
    category_specializations?: OrganizerCategory[];
    logo_path?: string | null;
    bio: string | null;
  };
  events: { data: ApiEvent[]; meta: ListingPagination };
  reviews: PublicReviews;
};

export const getPublicOrganizer = cache(async (slug: string, eventPage: number, reviewPage: number) => {
  if (!/^[a-z0-9-]{1,140}$/.test(slug)) return null;
  const params = new URLSearchParams({ event_page: String(eventPage), review_page: String(reviewPage) });
  const response = await fetch(apiUrl(`organizers/${slug}`, params), {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Organizer profile could not be loaded.");
  const { data }: { data: OrganizerResponse } = await response.json();

  return { ...data, events: { ...data.events, data: data.events.data.map(toCatalogEvent) } };
});
