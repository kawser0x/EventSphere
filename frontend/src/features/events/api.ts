import "server-only";

import { cache } from "react";
import { apiUrl } from "@/lib/api-url";
import type { CatalogEvent, EventCategory, EventSort } from "./catalog";
import { catalogEventFromApi, type ApiEvent } from "./event-data";

export type { ApiEvent } from "./event-data";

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

export function toCatalogEvent(event: ApiEvent): CatalogEvent {
  return catalogEventFromApi(event, apiUrl("").href);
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
