import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminDashboard } from "@/features/dashboard/admin-dashboard";
import { CustomerDashboard } from "@/features/dashboard/customer-dashboard";
import { OrganizerDashboard } from "@/features/organizers/organizer-dashboard";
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
  if (role === "user") return <CustomerDashboard account={session.user} />;

  return <AdminDashboard account={session.user} filters={await searchParams} />;
}
