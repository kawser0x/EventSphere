import Link from "next/link";
import { ListingForm } from "@/features/events/listing-form";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import type { ListingPagination } from "@/features/events/management";
import { organizerFieldClass, organizerSaveClass, organizerSecondaryClass } from "@/features/organizers/form-styles";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Create event | EventSphere" };

const path = "/dashboard/admin/events/new";
const panel = "rounded-2xl border border-line bg-surface p-5 sm:p-6";
type OrganizerChoice = { id: string; business_name: string; district: string | null };
type OrganizerChoices = { data: OrganizerChoice[]; meta: ListingPagination & { districts: string[] } };

export default async function NewAdminEventPage({ searchParams }: PageProps<"/dashboard/admin/events/new">) {
  await requireDashboardSession("admin");
  const filters = await searchParams;
  const selected = typeof filters.organizer === "string" && /^[1-9][0-9]{0,19}$/.test(filters.organizer) ? filters.organizer : "";
  const search = typeof filters.q === "string" ? filters.q.trim().slice(0, 120) : "";
  const page = typeof filters.page === "string" && /^[1-9][0-9]{0,8}$/.test(filters.page) ? filters.page : "1";
  const result = await fetchAccountData<OrganizerChoices>(
    "admin/events/organizers", new URLSearchParams(selected ? { id: selected } : { page, q: search }),
  ).catch(() => null);
  const organizer = selected ? result?.data[0] : undefined;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-8">
        <Link href="/dashboard/admin/events?status=all" className="text-sm font-medium underline underline-offset-4">Back to events</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Create listing</h1>
        {!result ? (
          <p role="alert" className={`${panel} text-sm text-danger`}>We couldn’t load approved organizers. Refresh to try again.</p>
        ) : organizer ? (
          <section aria-label="New listing details" className={panel}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-moss">Organizer</p>
                <p className="wrap-anywhere font-semibold">{organizer.business_name}</p>
              </div>
              <Link href={path} className={organizerSecondaryClass}>Change organizer</Link>
            </div>
            <ListingForm scope="admin" apiBase={apiUrl("").href} organizerId={organizer.id} districts={result.meta.districts} />
          </section>
        ) : selected ? (
          <div className={panel}>
            <p role="alert" className="text-sm text-danger">This organizer is unavailable.</p>
            <Link href={path} className={`${organizerSecondaryClass} mt-3`}>Choose another organizer</Link>
          </div>
        ) : (
          <section aria-labelledby="select-organizer-heading" className={panel}>
            <h2 id="select-organizer-heading" className="text-lg font-semibold">Choose an approved organizer</h2>
            <form action={path} className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 basis-56 text-sm font-medium">
                Search by business name or district
                <input name="q" type="search" defaultValue={search} maxLength={120} className={`${organizerFieldClass} mt-1`} />
              </label>
              <button className={organizerSaveClass}>Search</button>
            </form>
            {result.data.length === 0 ? (
              <p className="mt-5 text-sm text-moss">{search ? "No approved organizers match your search." : "No approved organizers are available."}</p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-t border-line">
                {result.data.map((choice) => (
                  <li key={choice.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="wrap-anywhere text-sm font-semibold">{choice.business_name}</p>
                      {choice.district && <p className="mt-0.5 text-xs text-moss">{choice.district}</p>}
                    </div>
                    <Link href={`${path}?organizer=${choice.id}`} className={organizerSecondaryClass}>
                      Select<span className="sr-only"> {choice.business_name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <ListingPaginationNav pagination={result.meta} label="Organizer pages"
              href={(number) => `${path}?${new URLSearchParams({ page: String(number), ...(search && { q: search }) })}`} />
          </section>
        )}
      </div>
    </div>
  );
}
