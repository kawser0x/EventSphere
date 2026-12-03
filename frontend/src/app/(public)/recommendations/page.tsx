import type { Metadata } from "next";
import Link from "next/link";
import { RecommendationForm } from "@/features/ai/recommendation-form";
import { organizerSaveClass } from "@/features/organizers/form-styles";
import { apiUrl } from "@/lib/api-url";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "Event recommendations | EventSphere",
  description: "Find events and service packages in Bangladesh for your date, group size, and total budget.",
};

export default async function RecommendationsPage() {
  const session = await getSession();
  const customer = session && (session.user.role ?? "user") === "user";
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());

  return (
    <div className="min-h-[70dvh] bg-[#f2f5ee]">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <header className="rounded-3xl bg-forest px-5 py-7 text-white sm:px-8 sm:py-9">
          <Link href="/explore" className="text-sm font-medium text-white/90 underline underline-offset-4">Back to Explore</Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Find an event that fits</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">Get recommendations across Bangladesh for your date, group size, and total budget.</p>
        </header>
        {customer ? <RecommendationForm apiBase={apiUrl("").href} today={today} /> : (
          <section className="mt-5 max-w-xl rounded-2xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Customer recommendations</h2>
            {session ? (
              <p className="mt-2 text-sm text-moss">Use a customer account to get recommendations.</p>
            ) : (
              <Link href="/login?returnTo=%2Frecommendations" className={`${organizerSaveClass} mt-4`}>Sign in to get recommendations</Link>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
