import type { BookingStatus } from "@/features/bookings/booking";
import type { ListingPagination } from "@/features/events/management";

export type ReviewStatus = "published" | "hidden" | "removed";

export type Review = {
  id: string;
  rating: number | null;
  comment: string;
  status: ReviewStatus;
  revision: number;
  moderation_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type BookingReview = {
  booking_id: string;
  event_title: string;
  booking_status: BookingStatus;
  review: Review | null;
};

export type PublicReviews = {
  data: { id: string; reviewer_name: string; rating: number; comment: string; created_at: string; event_title?: string }[];
  meta: ListingPagination & { organizer_rating: { average: number | null; count: number } };
};
