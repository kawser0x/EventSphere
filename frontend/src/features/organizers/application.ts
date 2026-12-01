import type { EventCategory } from "@/features/events/catalog";

export const applicationStatuses = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
} as const;

export const applicationStatusStyles = {
  pending: "border-amber-200 bg-amber-50 text-amber-900",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-900",
  rejected: "border-red-200 bg-red-50 text-red-800",
} as const;

export const documentTypes = {
  trade_license: "Trade license",
  business_proof: "Business proof",
} as const;

export type ApplicationStatus = keyof typeof applicationStatuses;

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
  category_specialization: EventCategory["id"] | null;
  bio: string | null;
  verification_status: ApplicationStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  documents: OrganizerDocument[];
};

export type ApplicationResponse = {
  data: OrganizerApplication | null;
  meta: { districts: string[] };
};

export type ReviewQueueResponse = {
  data: OrganizerApplication[];
  meta: { page: number; total_pages: number };
};

export type OrganizerOverview = {
  counts: { total: number; published: number; pending: number };
  recent_events: {
    id: string;
    slug: string;
    title: string;
    event_date: string;
    status: ApplicationStatus | "completed" | "cancelled";
    is_public: boolean;
  }[];
};
