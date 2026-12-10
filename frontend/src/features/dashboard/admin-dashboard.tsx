import { OrganizerReviewSection } from "@/features/organizers/dashboard";
import { fetchAccountData } from "@/lib/api-profile";
import { WorkspaceHeader, WorkspaceLinks } from "./workspace";

type AdminStats = {
  registered_users: number;
  pending_events: number;
  pending_organizers: number;
  total_bookings: number;
  hidden_reviews: number;
};

export async function AdminDashboard({ account, filters }: {
  account: { name: string; email: string };
  filters: Record<string, string | string[] | undefined>;
}) {
  const result = await fetchAccountData<{ data: AdminStats }>("admin/stats").catch(() => null);
  const counts = result?.data;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <WorkspaceHeader title="Admin dashboard" {...account} />
        <WorkspaceLinks label="Admin dashboard sections" links={[
          { label: "Manage events", href: "/dashboard/admin/events", count: counts?.pending_events, description: "Listings awaiting approval" },
          { label: "User accounts", href: "/dashboard/admin/users", count: counts?.registered_users, description: "Registered accounts" },
          { label: "All bookings", href: "/dashboard/admin/bookings", count: counts?.total_bookings, description: "Ticket and service reservations" },
          { label: "Review moderation", href: "/dashboard/admin/reviews?status=hidden", count: counts?.hidden_reviews, description: "Hidden customer reviews" },
          { label: "Blog posts", href: "/dashboard/admin/blogs", description: "Published posts by author" },
        ]} />
        {!result && <p role="alert" className="mt-4 text-sm text-danger">We couldn’t load the dashboard counts. Refresh to try again.</p>}
        <OrganizerReviewSection filters={filters} pendingCount={counts?.pending_organizers} />
      </div>
    </div>
  );
}
