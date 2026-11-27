import "server-only";

import { headers } from "next/headers";
import { apiUrl } from "./api-url";
import { auth } from "./auth";

export async function getApiProfile() {
  const { token } = await auth.api.getToken({ headers: await headers() });
  const response = await fetch(apiUrl("me"), {
    cache: "no-store",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) throw new Error(`Profile API returned HTTP ${response.status}`);

  const result: { data: { name: string; email: string } } = await response.json();
  return result.data;
}
