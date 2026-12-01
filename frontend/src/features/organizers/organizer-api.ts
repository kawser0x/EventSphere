type ErrorResponse = { error?: { message?: string; fields?: Record<string, string> } };

export class OrganizerApiError extends Error {
  constructor(message: string, readonly fields: Record<string, string> = {}) {
    super(message);
  }
}

export async function requestOrganizerApi(base: string, path: string, init?: RequestInit) {
  const session = await fetch("/api/auth/token", { cache: "no-store" });
  if (!session.ok) throw new OrganizerApiError("Sign in again to continue.");
  const { token }: { token?: string } = await session.json();
  if (!token) throw new OrganizerApiError("Sign in again to continue.");

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(new URL(path, base), {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    const payload: ErrorResponse | null = await response.json().catch(() => null);
    throw new OrganizerApiError(payload?.error?.message ?? "Please try again.", payload?.error?.fields);
  }

  return response;
}
