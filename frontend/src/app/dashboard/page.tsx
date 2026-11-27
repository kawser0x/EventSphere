import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Dashboard | EventSphere" };

export default async function DashboardPage() {
  const { role } = await requireDashboardSession();
  redirect(`/dashboard/${role}`);
}
