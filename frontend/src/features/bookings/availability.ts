import "server-only";

import { apiUrl } from "@/lib/api-url";
import type { Availability } from "./booking";

export async function getAvailability(id: string) {
  const response = await fetch(apiUrl(`events/${id}/availability`), {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Booking availability could not be loaded.");
  const { data }: { data: Availability } = await response.json();
  return data;
}
