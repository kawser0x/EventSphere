import { redirect } from "next/navigation";
import { requireDashboardSession } from "@/lib/auth-session";

export async function GET() {
  const { role } = await requireDashboardSession();
  redirect(`/dashboard/${role}`);
}
