import type { Booking } from "@/features/bookings/booking";
import type { EventCategory } from "@/features/events/catalog";

export const applicationStatuses = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
} as const;

export const applicationStatusStyles = {
  pending: "border-warning-border bg-warning-surface text-warning",
  approved: "border-success-border bg-success-surface text-success",
  rejected: "border-danger-border bg-danger-surface text-danger",
} as const;

export const documentTypes = {
  trade_license: "Trade license",
  business_proof: "Business proof",
} as const;

export type ApplicationStatus = keyof typeof applicationStatuses;
export type OrganizerCategory = EventCategory["id"];

export function organizerCategories(profile: { category_specialization: OrganizerCategory | null; category_specializations?: OrganizerCategory[] } | null) {
  return profile?.category_specializations ?? (profile?.category_specialization ? [profile.category_specialization] : []);
}

export type OrganizerDocument = {
  id: string;
  document_type: keyof typeof documentTypes;
  original_name: string;
};

export type OrganizerApplication = {
  id: string;
  business_name: string;
  phone: string | null;
  district: string | null;
  address: string | null;
  category_specialization: OrganizerCategory | null;
  category_specializations?: OrganizerCategory[];
  bio: string | null;
  verification_status: ApplicationStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  documents: OrganizerDocument[];
};

export type ApplicationResponse = {
  data: OrganizerApplication | null;
  meta: { districts: string[]; logo_path?: string | null };
};

export type ReviewQueueResponse = {
  data: OrganizerApplication[];
  meta: { page: number; total_pages: number };
};

export type OrganizerOverview = {
  counts: { total: number; published: number; pending: number };
  bookings: {
    counts: { pending: number; upcoming: number };
    pending_requests: Booking[];
  };
  recent_events: {
    id: string;
    slug: string;
    title: string;
    event_date: string;
    status: ApplicationStatus | "completed" | "cancelled";
    is_public: boolean;
  }[];
};
