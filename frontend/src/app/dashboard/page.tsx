import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = { title: "Dashboard | EventSphere" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <h1 className="text-4xl font-semibold tracking-tight">Dashboard</h1>
      <section className="mt-6 max-w-xl rounded-[1.35rem] border border-line bg-white p-6">
        <h2 className="text-xl font-semibold">{session.user.name}</h2>
        <p className="mt-1 break-words text-sm text-moss">{session.user.email}</p>
        <div className="mt-5"><SignOutButton /></div>
      </section>
    </div>
  );
}
