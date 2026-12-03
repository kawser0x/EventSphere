import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import { apiUrl } from "./api-url";
import { auth } from "./auth";

const getToken = cache(async () => {
  const { token } = await auth.api.getToken({ headers: await headers() });
  return token;
});

export class AccountApiError extends Error {
  constructor(readonly status: number) {
    super(`Account API returned HTTP ${status}`);
  }
}

export async function fetchAccountData<T>(path: string, params?: URLSearchParams): Promise<T> {
  const token = await getToken();
  const response = await fetch(apiUrl(path, params), {
    cache: "no-store",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) throw new AccountApiError(response.status);

  return response.json() as Promise<T>;
}

export async function getApiProfile() {
  const result = await fetchAccountData<{ data: { name: string; email: string } }>("me");
  return result.data;
}
