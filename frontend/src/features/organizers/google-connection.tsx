"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { organizerSecondaryClass } from "./form-styles";

const profilePath = "/dashboard/organizer/account";

export function GoogleConnection({ email, connected, failed }: { email: string; connected: boolean | null; failed: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(failed ? "Couldn’t connect Google. Choose the Google account with your sign-in email." : "");

  async function connect() {
    setError("");
    setPending(true);
    try {
      const result = await authClient.linkSocial({
        provider: "google",
        loginHint: email,
        callbackURL: profilePath,
        errorCallbackURL: `${profilePath}?googleLink=failed`,
      });
      if (result.error) throw new Error(result.error.message);
    } catch {
      setError("Couldn’t start the Google connection. Try again.");
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="google-sign-in-heading" className="px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="google-sign-in-heading" className="text-sm font-semibold">Google sign-in</h2>
          <p className="mt-0.5 text-sm text-moss">
            {connected === null ? "Couldn’t check your connection. Refresh to try again." : connected ? "Connected" : "Not connected"}
          </p>
        </div>
        {connected === false && (
          <button type="button" onClick={connect} disabled={pending} className={organizerSecondaryClass}>
            {pending ? "Opening Google…" : "Connect Google"}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}
