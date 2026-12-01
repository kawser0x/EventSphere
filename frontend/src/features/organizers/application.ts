import type { EventCategory } from "@/features/events/catalog";

export const applicationStatuses = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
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
