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

export async function fetchAccountResponse(path: string, params?: URLSearchParams, accept = "application/json") {
  const token = await getToken();
  const response = await fetch(apiUrl(path, params), {
    cache: "no-store",
    headers: { Accept: accept, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) throw new AccountApiError(response.status);

  return response;
}

export async function fetchAccountData<T>(path: string, params?: URLSearchParams): Promise<T> {
  const response = await fetchAccountResponse(path, params);
  return response.json() as Promise<T>;
}
