import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccountActions } from "@/features/dashboard/account-actions";
import { formatEventDate } from "@/features/events/catalog";
import { ListingPaginationNav } from "@/features/events/listing-pagination";
import { organizerFieldClass, organizerSaveClass } from "@/features/organizers/form-styles";
import { auth } from "@/lib/auth";
import { isAccountRole, isAccountSuspended, requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "User accounts | EventSphere" };

const roles = { user: "Customer", organizer: "Organizer", admin: "Admin" } as const;
const limit = 12;

export default async function AdminUsers({ searchParams }: PageProps<"/dashboard/admin/users">) {
  const { role } = await requireDashboardSession();
  if (role !== "admin") redirect(`/dashboard/${role}`);

  const filters = await searchParams;
  const search = typeof filters.q === "string" ? filters.q.trim().slice(0, 120) : "";
  const searchField = filters.field === "name" ? "name" : "email";
  const selectedRole = typeof filters.role === "string" && isAccountRole(filters.role) ? filters.role : "";
  const page = typeof filters.page === "string" && /^[1-9][0-9]{0,8}$/.test(filters.page) ? Number(filters.page) : 1;
  const requestHeaders = await headers();

  function href(number: number) {
    const query = new URLSearchParams({ page: String(number) });
    if (search) {
      query.set("q", search);
      query.set("field", searchField);
    }
    if (selectedRole) query.set("role", selectedRole);
    return `/dashboard/admin/users?${query}`;
  }

  const result = await auth.api.listUsers({ headers: requestHeaders, query: {
    limit, offset: (page - 1) * limit, sortBy: "id", sortDirection: "asc",
    ...(search ? { searchField, searchValue: search } : {}),
    ...(selectedRole ? { filterField: "role", filterValue: selectedRole } : {}),
  } }).catch(() => null);
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / limit));
  if (result && page > totalPages) redirect(href(totalPages));

  return (
    <div className="min-h-[70dvh] bg-[#f2f5ee]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link href="/dashboard/admin" className="text-sm font-medium underline underline-offset-4">Back to admin dashboard</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">User accounts</h1>
        <form action="/dashboard/admin/users" className="mt-5 grid items-end gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="text-sm font-medium">Search accounts<input name="q" type="search" maxLength={120} defaultValue={search} className={`${organizerFieldClass} mt-1`} /></label>
          <div>
            <label htmlFor="account-search-field" className="text-sm font-medium">Search by</label>
            <select id="account-search-field" name="field" defaultValue={searchField} className={`${organizerFieldClass} mt-1`}>
              <option value="email">Email</option><option value="name">Name</option>
            </select>
          </div>
          <div>
            <label htmlFor="account-role-filter" className="text-sm font-medium">Role</label>
            <select id="account-role-filter" name="role" defaultValue={selectedRole} className={`${organizerFieldClass} mt-1`}>
              <option value="">All roles</option>{Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <button type="submit" className={`${organizerSaveClass} justify-center`}>Search</button>
        </form>
        {!result && <p role="alert" className="mt-5 rounded-xl border border-line bg-white p-4 text-sm text-red-700">We couldn’t load accounts. Refresh to try again.</p>}
        {result && <p className="mt-5 text-sm text-moss">{result.total} {result.total === 1 ? "account" : "accounts"} found</p>}
        <div className="mt-3 space-y-3">
          {result?.users.map((user) => {
            const userRole = user.role ?? "user";
            const suspended = isAccountSuspended(user);
            return (
              <article key={user.id} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="wrap-anywhere text-lg font-semibold">{user.name}</h2>
                    <p className="wrap-anywhere text-sm text-moss">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="rounded-full border border-line px-2.5 py-1">{isAccountRole(userRole) ? roles[userRole] : userRole}</span>
                    <span className={`rounded-full border px-2.5 py-1 ${suspended ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
                      {suspended ? "Suspended" : "Active"}
                    </span>
                  </div>
                </header>
                <p className="mt-3 text-sm text-moss">Joined <time dateTime={new Date(user.createdAt).toISOString()}>{formatEventDate(new Date(user.createdAt).toISOString())}</time></p>
                {suspended && user.banReason && <p className="mt-3 whitespace-pre-wrap wrap-anywhere rounded-lg bg-red-50 p-3 text-sm text-red-800">{user.banReason}</p>}
                {(userRole === "user" || userRole === "organizer") && <AccountActions key={`${userRole}-${suspended}`} id={user.id} role={userRole} suspended={suspended} />}
              </article>
            );
          })}
        </div>
        {result && <ListingPaginationNav pagination={{ page, total_pages: totalPages, total: result.total, per_page: limit }} href={href} label="Account pages" />}
      </div>
    </div>
  );
}
