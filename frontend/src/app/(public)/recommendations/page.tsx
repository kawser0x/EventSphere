import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RecommendationChat } from "@/features/ai/recommendation-chat";
import { organizerSaveClass } from "@/features/organizers/form-styles";
import { apiUrl } from "@/lib/api-url";
import { getSession } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "AI ask | EventSphere",
  description: "Find events and service packages in Bangladesh for your date, group size, and total budget.",
};

export default async function RecommendationsPage() {
  const session = await getSession();
  const role = session ? (session.user.role ?? "user") : undefined;
  if (role === "organizer") redirect("/dashboard/organizer/ai-ask");

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-forest sm:text-5xl">AI ask</h1>
            <p className="mt-2 max-w-xl text-sm text-moss sm:text-base">Find events and service packages across Bangladesh in a conversation.</p>
          </div>
          <Link href="/explore" className="rounded-sm text-sm font-medium text-forest underline underline-offset-4 outline-offset-4 focus-visible:outline-2">Back to Explore</Link>
        </header>
        {role === "user" ? <RecommendationChat apiBase={apiUrl("").href} canBook /> : (
          <section className="max-w-xl rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Chat with the event assistant</h2>
            {session ? (
              <p className="mt-2 text-sm text-moss">Use a customer account to get recommendations.</p>
            ) : (
              <Link href="/login?returnTo=%2Frecommendations" className={`${organizerSaveClass} mt-4`}>Sign in to start</Link>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
