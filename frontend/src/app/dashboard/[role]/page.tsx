import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminDashboard } from "@/features/dashboard/admin-dashboard";
import { CustomerDashboard } from "@/features/dashboard/customer-dashboard";
import { OrganizerDashboard, OrganizerOverviewLoading } from "@/features/organizers/organizer-dashboard";
import { dashboardNames, isAccountRole, requireDashboardSession } from "@/lib/auth-session";

export async function generateMetadata({ params }: PageProps<"/dashboard/[role]">): Promise<Metadata> {
  const { role } = await params;

  return { title: `${isAccountRole(role) ? dashboardNames[role] : "Dashboard"} | EventSphere` };
}

export default async function RoleDashboard({ params, searchParams }: PageProps<"/dashboard/[role]">) {
  const { role: requestedRole } = await params;
  if (!isAccountRole(requestedRole)) notFound();
  const { session, role } = await requireDashboardSession(requestedRole);
  if (role === "organizer") {
    return (
      <Suspense fallback={<OrganizerOverviewLoading />}>
        <OrganizerDashboard account={session.user} />
      </Suspense>
    );
  }
  if (role === "user") return <CustomerDashboard account={session.user} />;

  return <AdminDashboard account={session.user} filters={await searchParams} />;
}
