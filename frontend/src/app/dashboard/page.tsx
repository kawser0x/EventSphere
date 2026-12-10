import { redirect } from "next/navigation";
import { accountReturnPath } from "@/features/auth/event-return";
import { requireDashboardSession } from "@/lib/auth-session";

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { role } = await requireDashboardSession();
  const returnTo = accountReturnPath((await searchParams).returnTo, role);
  redirect(returnTo ?? `/dashboard/${role}`);
}
