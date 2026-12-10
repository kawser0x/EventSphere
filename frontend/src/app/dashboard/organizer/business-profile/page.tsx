import Link from "next/link";
import { AccountImageUpload } from "@/features/auth/account-image-upload";
import { requireOrganizerDashboard } from "@/features/events/management-api";
import type { ApplicationResponse } from "@/features/organizers/application";
import { BusinessProfileForm } from "@/features/organizers/business-profile-form";
import { fetchAccountData } from "@/lib/api-profile";
import { apiUrl } from "@/lib/api-url";

export const metadata = { title: "Business profile | EventSphere" };

const panel = "min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-sm shadow-brand-shadow/5 sm:p-6";

export default async function OrganizerBusinessProfilePage() {
  await requireOrganizerDashboard();
  const application = await fetchAccountData<ApplicationResponse>("organizer/application").catch(() => null);
  const profile = application?.data;
  const apiBase = apiUrl("").href;

  return (
    <div className="min-h-[70dvh] bg-workspace">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-8">
        <Link href="/dashboard/organizer" className="text-sm font-medium underline underline-offset-4">Back to dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Business profile</h1>
        {!application ? (
          <p role="alert" className={`${panel} text-sm text-danger`}>We couldn’t load your business profile. Refresh to try again.</p>
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
            <section aria-labelledby="business-details-title" className={panel}>
              <h2 id="business-details-title" className="text-lg font-semibold tracking-tight">Business details</h2>
              {profile?.verification_status === "approved" ? <BusinessProfileForm profile={profile} apiBase={apiBase} /> : (
                <p className="mt-2 text-sm leading-relaxed text-moss">
                  You can edit these details after your application is approved.{" "}
                  <Link href="/dashboard/organizer/verification" className="font-semibold text-forest underline underline-offset-4">View verification</Link>
                </p>
              )}
            </section>
            <section aria-labelledby="business-logo-title" className={panel}>
              <h2 id="business-logo-title" className="text-lg font-semibold tracking-tight">Business logo</h2>
              <p className="mt-1 text-sm text-moss">Your logo appears on your approved public organizer profile.</p>
              <AccountImageUpload kind="logo" apiBase={apiBase} path="organizer/images/logo" image={application.meta.logo_path} />
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
