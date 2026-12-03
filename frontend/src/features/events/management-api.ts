import "server-only";

import { redirect } from "next/navigation";
import { fetchAccountData } from "@/lib/api-profile";
import { requireDashboardSession } from "@/lib/auth-session";
import type { OrganizerListingsResponse } from "./management";

export async function requireOrganizerDashboard() {
  const { role } = await requireDashboardSession();
  if (role !== "organizer") redirect(`/dashboard/${role}`);
}

export function getOrganizerListings(page = "1") {
  return fetchAccountData<OrganizerListingsResponse>("organizer/events", new URLSearchParams({ page }));
}
