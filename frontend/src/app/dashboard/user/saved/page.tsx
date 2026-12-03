import Link from "next/link";
import { redirect } from "next/navigation";
import { toCatalogEvent, type ApiEvent } from "@/features/events/api";
import { EventCard } from "@/features/events/event-card";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import type { ListingPagination } from "@/features/events/management";
import { SaveEventButton } from "@/features/events/save-event-button";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Saved events | EventSphere" };

type SavedItem = { event_id: string; title: string; event: ApiEvent | null };

export default async function SavedEventsPage({ searchParams }: PageProps<"/dashboard/user/saved">) {
  const { role } = await requireDashboardSession();
  if (role !== "user") redirect(`/dashboard/${role}`);
  const params = await searchParams;
  const page = typeof params.page === "string" && /^[1-9][0-9]{0,8}$/.test(params.page) ? params.page : "1";
  const result = await fetchAccountData<{ data: SavedItem[]; meta: ListingPagination }>(
    "saved-events", new URLSearchParams({ page }),
  ).catch(() => null);
  const apiBase = apiUrl("").href;

  return (
    <div className="min-h-[70dvh] bg-[#f2f5ee]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/user" className="text-sm font-medium underline underline-offset-4">Back to dashboard</Link>
        <header className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Saved events</h1>
          <Link href="/explore" className="text-sm font-semibold underline underline-offset-4">Explore events</Link>
        </header>
        {!result && <p role="alert" className="mt-5 rounded-xl border border-line bg-white p-4 text-sm text-red-700">We couldn’t load your saved events. Refresh to try again.</p>}
        {result?.data.length === 0 && <p className="mt-5 rounded-xl border border-line bg-white p-4 text-sm text-moss">No saved events yet.</p>}
        {result && result.data.length > 0 && (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.map((item) => (
              <li key={item.event_id} className="flex min-w-0 flex-col gap-3">
                <div className="grow">
                  {item.event ? <EventCard event={toCatalogEvent(item.event)} /> : (
                    <div className="h-full rounded-[1.35rem] border border-line bg-white p-5">
                      <h2 className="wrap-anywhere text-lg font-semibold">{item.title}</h2>
                      <p className="mt-2 text-sm text-moss">This saved listing is currently unavailable.</p>
                    </div>
                  )}
                </div>
                <SaveEventButton apiBase={apiBase} eventId={item.event_id} initiallySaved inSavedList />
              </li>
            ))}
          </ul>
        )}
        {result && <ListingPaginationNav pagination={result.meta} label="Saved event pages" href={(number) => `/dashboard/user/saved?page=${number}`} />}
      </div>
    </div>
  );
}
