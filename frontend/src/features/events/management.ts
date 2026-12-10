import { applicationStatusStyles } from "@/features/organizers/application";
import type { CatalogEvent } from "./catalog";

export type ManagedEventStatus = "pending" | "approved" | "rejected" | "cancelled" | "completed";

export type ManagedEvent = Pick<CatalogEvent, "id" | "slug" | "title" | "description" | "category" | "type" | "venue" | "location" | "price" | "capacity"> & {
  district: string;
  event_date: string;
  organizer_name: string;
  organizer_verified: boolean;
  status: ManagedEventStatus;
  revision: number;
  reviewed_at: string | null;
  rejection_reason: string | null;
  cover_revision: number | null;
};

export type ListingPagination = { page: number; per_page: number; total: number; total_pages: number };
export type ListingAccess = { can_manage: boolean; districts: string[] };
export type OrganizerListingsResponse = { data: ManagedEvent[]; meta: ListingPagination & ListingAccess };
export type OrganizerListingResponse = { data: ManagedEvent; meta: ListingAccess };

const neutral = "border-line bg-cream-shade text-moss";
export const managedStatuses = {
  pending: { label: "In review", style: applicationStatusStyles.pending },
  approved: { label: "Published", style: applicationStatusStyles.approved },
  rejected: { label: "Rejected", style: applicationStatusStyles.rejected },
  cancelled: { label: "Cancelled", style: neutral },
  completed: { label: "Completed", style: neutral },
} satisfies Record<ManagedEventStatus, { label: string; style: string }>;

export function listingIsEditable(status: ManagedEventStatus) {
  return status !== "completed" && status !== "cancelled";
}
