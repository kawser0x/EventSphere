import "server-only";

import { fetchAccountData } from "@/lib/api-profile";
import { requireDashboardSession } from "@/lib/auth-session";
import type { OrganizerListingsResponse } from "./management";

export async function requireOrganizerDashboard() {
  await requireDashboardSession("organizer");
}

export function getOrganizerListings(page = "1") {
  return fetchAccountData<OrganizerListingsResponse>("organizer/events", new URLSearchParams({ page }));
}
