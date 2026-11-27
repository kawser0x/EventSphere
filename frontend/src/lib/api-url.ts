import "server-only";

export function apiUrl(path: string, params?: URLSearchParams) {
  const base = (process.env.EVENTSPHERE_API_URL || "http://127.0.0.1:8080/api/v1").replace(/\/+$/, "");
  const url = new URL(`${base}/${path}`);

  if (params) url.search = params.toString();

  return url;
}
