import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { OrganizerReviewSection } from "@/features/organizers/dashboard";
import { OrganizerDashboard } from "@/features/organizers/organizer-dashboard";
import { getApiProfile } from "@/lib/api-profile";
import { dashboardNames, isAccountRole, requireDashboardSession } from "@/lib/auth-session";

export async function generateMetadata({ params }: PageProps<"/dashboard/[role]">): Promise<Metadata> {
  const { role } = await params;

  return { title: `${isAccountRole(role) ? dashboardNames[role] : "Dashboard"} | EventSphere` };
}

export default async function RoleDashboard({ params, searchParams }: PageProps<"/dashboard/[role]">) {
  const { role: requestedRole } = await params;
  const { session, role } = await requireDashboardSession();

  if (!isAccountRole(requestedRole)) notFound();
  if (requestedRole !== role) redirect(`/dashboard/${role}`);
  if (role === "organizer") return <OrganizerDashboard account={session.user} />;

  const profile = await getApiProfile().catch(() => session.user);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <h1 className="text-4xl font-semibold tracking-tight">{dashboardNames[role]}</h1>
      <section className="mt-6 max-w-xl rounded-[1.35rem] border border-line bg-white p-6">
        <h2 className="break-words text-xl font-semibold">{profile.name}</h2>
        <p className="mt-1 break-words text-sm text-moss">{profile.email}</p>
        <div className="mt-5"><SignOutButton /></div>
      </section>
      {role === "user" && (
        <nav aria-label="Customer dashboard sections" className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard/user/bookings" className="rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep-forest">
            My bookings
          </Link>
          <Link href="/dashboard/user/saved" className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:border-forest/50">
            Saved events
          </Link>
        </nav>
      )}
      {role === "admin" && (
        <>
          <nav aria-label="Admin dashboard sections" className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard/admin/events" className="rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep-forest">
              Listing reviews
            </Link>
            <Link href="/dashboard/admin/bookings" className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:border-forest/50">
              All bookings
            </Link>
            <Link href="/dashboard/admin/reviews" className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:border-forest/50">
              Review moderation
            </Link>
          </nav>
          <OrganizerReviewSection filters={await searchParams} />
        </>
      )}
    </div>
  );
}
