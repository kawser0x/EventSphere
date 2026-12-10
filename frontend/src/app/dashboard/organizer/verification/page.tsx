import Link from "next/link";
import { requireOrganizerDashboard } from "@/features/events/management-api";
import type { ApplicationResponse } from "@/features/organizers/application";
import { OrganizerApplicationSection } from "@/features/organizers/dashboard";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";

export const metadata = { title: "Organizer verification | EventSphere" };

export default async function OrganizerVerificationPage() {
  await requireOrganizerDashboard();
  const application = await fetchAccountData<ApplicationResponse>("organizer/application").catch(() => null);

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-8">
        <Link href="/dashboard/organizer" className="text-sm font-medium underline underline-offset-4">Back to dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Verification</h1>
        <OrganizerApplicationSection result={application} apiBase={apiUrl("").href} />
      </div>
    </div>
  );
}
