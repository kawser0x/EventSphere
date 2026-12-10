import { headers } from "next/headers";
import { AccountImageUpload } from "@/features/auth/account-image-upload";
import { AccountProfileForm } from "@/features/auth/account-profile-form";
import { GoogleConnection } from "@/features/organizers/google-connection";
import { apiUrl } from "@/lib/api-url";
import { auth, googleSignInEnabled } from "@/lib/auth";
import { requireDashboardSession } from "@/lib/auth-session";

export const metadata = { title: "Organizer account | EventSphere" };

export default async function OrganizerAccountPage({ searchParams }: PageProps<"/dashboard/organizer/account">) {
  const { session } = await requireDashboardSession("organizer");
  const account = session.user;
  const { googleLink } = await searchParams;
  const accounts = googleSignInEnabled ? await auth.api.listUserAccounts({ headers: await headers() }).catch(() => null) : null;
  const initials = account.name.trim().split(/\s+/u).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toLocaleUpperCase() || "ES";

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-[clamp(1.65rem,4vw,2.25rem)] leading-tight font-semibold tracking-tight text-deep-forest">Account profile</h1>
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface shadow-sm shadow-brand-shadow/5">
        <section aria-labelledby="profile-photo-heading" className="px-4 py-4 sm:px-6 sm:py-5">
          <AccountImageUpload compact kind="profile" apiBase={apiUrl("").href}
            path="organizer/images/profile" image={account.image} initials={initials} />
        </section>
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          <AccountProfileForm compact account={account} />
        </div>
        {googleSignInEnabled && <GoogleConnection email={account.email}
          connected={accounts ? accounts.some(({ providerId }) => providerId === "google") : null} failed={googleLink === "failed"} />}
      </div>
    </div>
  );
}
